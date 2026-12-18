"""One entry point for reviewed GTNH capture, compilation, calibration and releases.

Every run uses a separate workspace. Check/plan never attach to a JVM. This tool
does not accept changed adapter hashes, change launcher arguments or deploy sites.
"""
import argparse
import hashlib
import importlib.util
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
import time
import uuid
from contextlib import contextmanager

from rwg2_dependencies import DEFAULT_CACHE, MAPPING_FILES, MAVEN_DIR, Rwg2CompilerCache
from worldgen_steps import STAGES, SESSION, steps

ROOT = Path(__file__).resolve().parents[1]
SOURCE_LAYOUT = json.loads((ROOT/'tools/source-layout.json').read_text(encoding='utf-8'))
SOURCE_DIRS = tuple(SOURCE_LAYOUT['directories'])
SOURCE_FILES = tuple(SOURCE_LAYOUT['files'])
DEPLOYED = 'artifacts/deployed'
PATH_KEYS = ('instance', 'runtime', 'previousDeploy', 'compilerCache', 'referenceSource', 'rwg2Sources', 'rwg2Jar', 'mappings', 'coverageTargets', 'extraTargets')
SUPPORTED_ENVIRONMENT = 'GTNH 2.9.0-beta-3'


class Blocked(Exception):
    def __init__(self, message, remedy=''):
        super().__init__(message)
        self.remedy = remedy


def read(path):
    return json.loads(Path(path).read_text('utf-8-sig'))


def save(path, data):
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    temp = path.with_suffix(path.suffix+'.tmp')
    temp.write_text(json.dumps(data, ensure_ascii=False, indent=2)+'\n', 'utf-8')
    temp.replace(path)


def digest(path):
    h = hashlib.sha256()
    with Path(path).open('rb') as source:
        for chunk in iter(lambda: source.read(1024*1024), b''):
            h.update(chunk)
    return h.hexdigest()


def files(path):
    path = Path(path)
    if path.is_symlink():
        raise Blocked('输入包含符号链接：'+str(path), '使用独立的实际文件目录，避免复制到工作区外的内容。')
    if path.is_file():
        yield path
    elif path.is_dir():
        for entry in sorted(path.iterdir()):
            if entry.name in ('.git', 'node_modules', '__pycache__') or entry.suffix in ('.pyc', '.log'):
                continue
            yield from files(entry)
    else:
        raise Blocked('缺少输入：'+str(path), '补齐配置中的路径；需要游戏/编译输入的文件不会从旧运行结果自动补齐。')


def tree_hash(paths):
    h = hashlib.sha256()
    for path in map(Path, paths):
        for file in files(path):
            h.update((str(path)+'/'+str(file.relative_to(path) if path.is_dir() else file.name)+'\0'+digest(file)).encode())
    return h.hexdigest()


def copy_tree(source, target):
    source, target = Path(source), Path(target)
    for file in files(source):
        dest = target/file.relative_to(source) if source.is_dir() else target
        dest.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(file, dest)


def load_config(path):
    path = Path(path).resolve()
    c = read(path)
    allowed = {'schemaVersion', 'mode', 'environment', 'pid', *PATH_KEYS}
    if set(c)-allowed:
        raise Blocked('未知配置字段：'+', '.join(sorted(set(c)-allowed)))
    if c.get('schemaVersion') != 1 or c.get('mode') not in ('release', 'refresh'):
        raise Blocked('配置需要 schemaVersion: 1 和 mode: release 或 refresh')
    for key in PATH_KEYS:
        if c.get(key):
            if not isinstance(c[key], str):
                raise Blocked('路径必须为字符串：'+key)
            c[key] = str((path.parent/c[key]).resolve())
    if c.get('pid') is not None and (type(c['pid']) is not int or c['pid'] < 1):
        raise Blocked('pid 必须为明确选定的游戏 Java 进程正整数 ID')
    return c


def module(work, name):
    spec = importlib.util.spec_from_file_location('workflow_'+name.replace('-', '_'), Path(work)/'tools'/f'{name}.py')
    result = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(result)
    return result


def instance_hash(c):
    if c['mode'] != 'refresh':
        return None
    game = Path(c['instance'])/'.minecraft'
    # Store hashes, never configuration contents or connection tokens.
    return tree_hash([game/'mods', game/'config'])


def identity(c, root=ROOT):
    external = [c['runtime']] if c['mode']=='release' else [c[k] for k in ('referenceSource', 'rwg2Sources', 'rwg2Jar', 'mappings', 'coverageTargets', 'extraTargets')]
    if c.get('previousDeploy'):
        external.append(c['previousDeploy'])
    elif (root/DEPLOYED).exists():
        external.append(root/DEPLOYED)
    if c['mode']=='refresh':
        external.extend(Path(c['compilerCache'])/name for name in ['repository', 'apache-maven-3.9.9'])
    return {'config': c, 'source': tree_hash([root/n for n in (*SOURCE_DIRS, *SOURCE_FILES)]),
            'inputs': tree_hash(external), 'instance': instance_hash(c)}


def workspace_hash(work):
    return tree_hash([work/n for n in (*SOURCE_DIRS, *SOURCE_FILES, DEPLOYED) if (work/n).exists()])


def verify_workspace(work, state):
    if state.get('workspaceSource') != workspace_hash(work):
        raise Blocked('独立工作区的源码已改变', '请在项目源码中修改适配器并开始新运行；不要直接修改旧工作区后复用校准记录。')


def inspect(c, root=ROOT, probe=False):
    issues = []
    executables = {'python': sys.executable}
    for name in (('node', 'java', 'javac', 'jar') if c['mode']=='refresh' else ('node',)):
        executables[name] = shutil.which(name)
        if not executables[name]:
            issues.append((f'找不到 {name}', '安装 Node.js；全量重采集还需要 JDK，使 java、javac、jar 可从当前终端运行。'))
    if executables['node']:
        version = subprocess.run([executables['node'], '--version'], capture_output=True, text=True, check=False)
        match = re.fullmatch(r'v(\d+)\.(\d+)\.(\d+)\s*', version.stdout)
        v = tuple(map(int, match.groups())) if match else (0, 0, 0)
        minimum = {22: (22, 23, 4), 24: (24, 22, 1), 26: (26, 12, 1)}
        if v[0] not in minimum or v < minimum[v[0]]:
            issues.append(('Node.js 版本不符合 package.json 要求', '使用 22.23.4+、24.22.1+ 或 26.12.1+ 对应分支。'))
    if executables.get('javac'):
        version = subprocess.run([executables['javac'], '-version'], capture_output=True, text=True, check=False)
        match = re.search(r'javac (\d+)', version.stdout+version.stderr)
        if not match or int(match[1]) < 17:
            issues.append(('JDK 编译器版本不足', '需要 JDK 17 或更高版本，以编译现有辅助程序和记录类型。'))
    required = ['runtime'] if c['mode']=='release' else ['instance', 'compilerCache', 'referenceSource', 'rwg2Sources', 'rwg2Jar', 'mappings', 'coverageTargets', 'extraTargets']
    if c.get('previousDeploy') and not (Path(c['previousDeploy'])/'index.html').is_file():
        issues.append(('上一部署目录缺少 index.html', '请将 previousDeploy 指向当前在线部署包的解压目录。'))
    for key in required:
        if key in ('rwg2Sources', 'rwg2Jar') and c.get(key):
            if not Path(c[key]).is_file():
                issues.append((key+' 需要 JAR 文件：'+str(c[key]), '请选择固定版本的 RWG2 归档文件。'))
        elif not c.get(key) or not Path(c[key]).exists():
            issues.append(('缺少 '+key+' 路径', '在配置文件中填写现有路径；相对路径以配置文件所在目录为基准。'))
    if c['mode']=='refresh':
        if os.name=='nt' and not str(root.resolve()).isascii():
            issues.append(('Windows JVM 附加通道不支持当前工作区的非 ASCII 路径', '把本工具源码放到仅含英文、数字等 ASCII 字符的路径后重采集；游戏实例路径可以保留中文。'))
        if c.get('environment') != SUPPORTED_ENVIRONMENT:
            issues.append(('尚未审查的整合包环境：'+str(c.get('environment')), '当前配方固定为 '+SUPPORTED_ENVIRONMENT+'。审查 tools/worldgen_steps.py、各适配器、build-rwg-preview.py/build-release.mjs 的环境元数据后再扩展；只改版本文字不算适配。'))
        if not c.get('pid'):
            issues.append(('未指定游戏 Java 进程 pid', '启动目标实例并明确填写对应 PID；不会猜测或启动游戏。'))
        if c.get('instance') and not (Path(c['instance'])/'.minecraft/mods').is_dir():
            issues.append(('实例目录需要包含 .minecraft/mods', '当前资源采集器使用实例根目录；请填写其上一层路径。'))
        for key in ['coverageTargets', 'extraTargets']:
            if c.get(key) and Path(c[key]).is_file():
                try:
                    targets = read(c[key])['targets']
                    if not isinstance(targets, list) or not targets or not all(isinstance(t.get('seed'), str) and re.fullmatch(r'-?\d+', t['seed']) and isinstance(t.get('chunk'), list) and len(t['chunk'])==2 and all(type(n) is int for n in t['chunk']) for t in targets):
                        raise ValueError('Invalid targets')
                except (ValueError, KeyError, TypeError, AttributeError):
                    issues.append((key+' 不是有效的覆盖计划', '计划格式为 {"targets":[{"seed":"0","chunk":[0,0]}]}；请审查覆盖范围，不接受空计划。'))
        if c.get('referenceSource'):
            for name in ['RwgStructurePredictor.java', 'TwilightForestFeaturePredictor.java']:
                if not (Path(c['referenceSource'])/'gtnh-worker/src/main/java/amidst/gtnh/worker'/name).is_file():
                    issues.append(('桌面参考源码缺少 '+name, 'referenceSource 应指向已审查的 Amidst-GTNH 源码根目录。'))
        cache = Rwg2CompilerCache(c.get('compilerCache') or root/DEFAULT_CACHE)
        for path in cache.missing_files():
            issues.append(('编译缓存缺少 '+str(path), '请核对 compilerCache，按 docs/rwg2-smooth.md 补齐离线编译工具。'))
        profile = read(root/'tools/rwg2-compiler/profile.json')
        for key, pin in [('rwg2Sources', 'sourceSha256'), ('rwg2Jar', 'jarSha256')]:
            if c.get(key) and Path(c[key]).is_file() and digest(c[key]) != profile[pin]:
                issues.append((key+' 与已审查 RWG2 输入不一致', '检查 tools/rwg2-compiler/profile.json 和 compile-rwg2.py，先适配和原始 JAR 对照，不自动接受新哈希。'))
        if c.get('mappings'):
            for name in MAPPING_FILES:
                path = Path(c['mappings'])/name
                if not path.is_file():
                    issues.append(('MCP 映射缺少 '+str(path), '提供 MCP stable 12 CSV 目录。'))
        if probe and not issues:
            try:
                hello = module(root, 'worker-query').query(c['instance'], 'hello')
                if hello.get('ok') is not True or hello.get('protocol') != 21:
                    issues.append(('全量采集链不兼容当前 Worker 协议 '+str(hello.get('protocol')), 'capture-resources.py、calibrate-extra.mjs 等仍要求协议 21；请统一适配后再运行。'))
            except (OSError, ValueError) as error:
                issues.append(('Worker 连接失败：'+type(error).__name__, '确认实例已启动、Worker 可响应且配置中的实例路径正确。'))
    elif c.get('runtime') and Path(c['runtime']).is_dir():
        try:
            info = read(Path(c['runtime'])/'build-info.json')
            registry = read(Path(c['runtime'])/'packs/registry.json')
            ids = {p['id'] for p in registry['packs']}
            required_ids = {'local-rwg-calibrated', 'local-twilight-calibrated', 'local-resources-calibrated', 'local-extra-dimensions-calibrated', 'local-uniform-biomes-calibrated', 'local-asteroids-calibrated'}
            if not required_ids <= ids or not info.get('environmentId') or not all(info.get('options', {}).get(k) for k in ['resources', 'surface', 'twilight', 'dungeons', 'space', 'endAsteroids']):
                raise ValueError('Incomplete runtime')
            for name in ['environment.json', 'display-revision.json', 'cpu-optimization.json']:
                if not (Path(c['runtime'])/name).is_file():
                    raise ValueError('Missing metadata')
        except (OSError, ValueError, KeyError, TypeError):
            issues.append(('运行时不完整或元数据无效', '选择完整源码附件的 runtime 或 private-packs/rwg-local-preview，不能使用基础 dist。'))
    return issues, executables


def prepare(root, run, c):
    work = run/'workspace'
    for name in (*SOURCE_DIRS, *SOURCE_FILES):
        copy_tree(root/name, work/name)
    (work/'.test-work').mkdir(exist_ok=True)
    (work/SESSION).mkdir(parents=True)
    if not c.get('previousDeploy') and (root/DEPLOYED).exists():
        if not (root/DEPLOYED/'index.html').is_file():
            raise Blocked('artifacts/deployed 缺少 index.html', '请检查已上线部署包的解压目录，或指定 previousDeploy。')
        copy_tree(root/DEPLOYED, work/DEPLOYED)
    if c['mode']=='release':
        for name in ['packs', 'environment.json', 'build-info.json', 'display-revision.json', 'cpu-optimization.json']:
            copy_tree(Path(c['runtime'])/name, work/'runtime'/name)
        for name in ['retained.json', 'retained']:
            source = Path(c['runtime'])/name
            if source.exists():
                copy_tree(source, work/'runtime'/name)
    else:
        for name in ['repository', MAVEN_DIR]:
            copy_tree(Path(c['compilerCache'])/name, work/DEFAULT_CACHE/name)
        copy_tree(c['referenceSource'], work/'reference/Amidst-GTNH')
    return work


def command_args(step, c, work, executables):
    values = {**c, **executables, 'work': str(work)}
    result = []
    for arg in step['command']:
        if arg == '{tests}':
            result.extend(str(p.relative_to(work)) for p in sorted((work/'tests').glob('*.test.mjs')))
        else:
            result.append(arg.format_map(values))
    return result


def run_command(command, work, log, secrets=()):
    # Argument arrays preserve spaces/Unicode and never invoke a command shell.
    with subprocess.Popen(command, cwd=work, env={**os.environ, 'PYTHONUTF8': '1'}, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True,
                          encoding='utf-8', errors='replace') as process:
        try:
            for line in process.stdout:
                for secret in secrets:
                    if secret:
                        line = line.replace(secret, '[redacted]')
                log.write(line)
                log.flush()
            code = process.wait()
        except BaseException:
            process.terminate()
            process.wait()
            raise
    if code:
        raise Blocked('子步骤失败，退出码 '+str(code), '查看该步骤日志，修复输入/适配或校准差异；后续步骤尚未执行。')


def action(step, c, work, executables, log, secrets):
    name = step['action']
    client = module(work, 'worker-query') if name != 'extract-rwg' else None
    if name == 'hello':
        value = client.query(c['instance'], 'hello')
        if value.get('ok') is not True or value.get('protocol') != 21:
            raise Blocked('当前 Worker 不能用于完整采集链', step['help'])
        for output in step['outputs']:
            save(work/output, value)
    elif name == 'capture-rwg':
        run_command([executables['java'], '--add-modules', 'jdk.attach', '-cp', 'artifacts/profile-agent', 'AttachCapture', str(c['pid']),
                     str(work/'artifacts/profile-agent/amidst-capture-entry.jar'), str(work/'private-packs/live-capture.properties')], work, log, secrets)
        output = work/'private-packs/live-isolated'
        if read(output/'capture-result.json').get('ok') is not True:
            raise Blocked('RWG 采集没有成功完成', step['help'])
        profiles = list((output/'profiles').glob('*.json'))
        if len(profiles) != 1:
            raise Blocked('RWG 初始化配置不是唯一一份，无法自动选择', step['help'])
        shutil.copy2(profiles[0], work/SESSION/'active-profile.json')
    elif name == 'extract-rwg':
        report = module(work, 'export-runtime').export(c['instance'], ['rwg.world.ChunkManagerRealistic', 'rwg.world.ChunkGeneratorRealistic'],
                    work/'private-packs/rwg-live-extraction.zip', work/'private-packs/live-isolated/classes')
        save(work/SESSION/'extraction-report.json', report)
        if any(report[k] for k in ('invalidEntries', 'ambiguousClasses', 'archiveErrors')):
            raise Blocked('提取结果存在歧义、缺失入口或归档错误', step['help'])
        # This is a conservative class closure. Missing full Minecraft/Forge
        # classes are not claimed as resolved: the next compiler independently
        # checks the reviewed slice's class hashes and required dependencies.
        log.write('保守依赖闭包中的缺失类已写入 extraction-report.json；下一步必须通过固定切片编译与校准。\n')
    elif name in ('ross-alias', 'deep-dark-alias'):
        hello = read(work/SESSION/'hello.json')
        key, namespace = ('ross128bDimensionId', 'bartworks:ross128b') if name=='ross-alias' else ('deepDarkDimensionId', 'extrautilities:deep_dark')
        value = client.query(c['instance'], 'biomes', 9223372036854775807, -517, -1031, 19, 35, 128,
                             dimension=hello[key], dimension_key=namespace)
        if value.get('ok') is not True:
            raise Blocked('群系别名参考采集失败', step['help'])
        save(work/step['outputs'][0], value)
    else:
        raise Blocked('未知内部步骤：'+str(name))


def output_hashes(work, step):
    result = {}
    for name in step['outputs']:
        path = work/name
        if not path.is_file() or path.stat().st_size == 0:
            raise Blocked('步骤未产生预期结果：'+name, step['help'])
        if path.suffix == '.json':
            data = read(path)
            if isinstance(data, dict) and (data.get('complete') is False or data.get('ok') is False or data.get('mismatches', 0)):
                raise Blocked('结果不完整或存在校准差异：'+name, step['help'])
        result[name] = digest(path)
    return result


def execute(work, run, c, executables, state, until=None, runner=run_command):
    token = ''
    if c['mode']=='refresh':
        text = (Path(c['instance'])/'.minecraft/config/amidstgtnhworker.cfg').read_text('utf-8')
        match = re.search(r'^\s*S:token=(.*)$', text, re.M)
        token = match[1].strip() if match else ''
    for step in steps(c):
        if until and STAGES.index(step['stage']) > STAGES.index(until):
            break
        previous = state['steps'].get(step['id'])
        if previous and previous['status']=='complete':
            try:
                unchanged = output_hashes(work, step) == previous['outputs']
            except (Blocked, OSError, ValueError):
                unchanged = False
            if not unchanged:
                state['status']='blocked'
                save(run/'state.json', state)
                raise Blocked('已完成步骤的产物发生变化：'+step['id'], '为避免混用新旧数据，请开始新的工作流；不要手动修改状态记录。')
            continue
        # Preserve failed-attempt outputs for diagnosis, but require new output
        # from the retry. This also handles the exporter's exclusive ZIP creation.
        retry_outputs = ['private-packs/live-isolated'] if step['action']=='capture-rwg' else step['outputs']
        for name in retry_outputs:
            old = work/name
            if old.exists():
                if not old.resolve().is_relative_to(work.resolve()) or old.is_symlink():
                    raise Blocked('工作流产物路径越出独立工作区：'+name)
                backup = run/'failed-outputs'/step['id']/uuid.uuid4().hex/Path(name).name
                backup.parent.mkdir(parents=True, exist_ok=True)
                old.rename(backup)
        record = {'status': 'running', 'stage': step['stage'], 'startedAt': time.time()}
        state['steps'][step['id']] = record
        state['status'] = 'running'
        state['currentStep'] = step['id']
        save(run/'state.json', state)
        print(f"[{step['stage']}] {step['id']}", flush=True)
        log_path = run/'logs'/(step['id']+'.log')
        log_path.parent.mkdir(exist_ok=True)
        try:
            with log_path.open('w', encoding='utf-8') as log:
                if step['action']:
                    action(step, c, work, executables, log, [token])
                else:
                    runner(command_args(step, c, work, executables), work, log, [token])
            record.update(status='complete', outputs=output_hashes(work, step), finishedAt=time.time())
        except (Exception, KeyboardInterrupt) as error:
            record.update(status='blocked', reason=str(error) if not token else str(error).replace(token, '[redacted]'),
                          remedy=step['help'] or getattr(error, 'remedy', ''), log=str(log_path))
            state['status'] = 'blocked'
            state['workspaceSource'] = workspace_hash(work)
            save(run/'state.json', state)
            raise Blocked(record['reason'], record['remedy']+'\n日志：'+str(log_path)) from None
        state['workspaceSource'] = workspace_hash(work)
        save(run/'state.json', state)
    state['status'] = 'complete' if all(state['steps'].get(s['id'], {}).get('status')=='complete' for s in steps(c)) else 'stopped'
    save(run/'state.json', state)


@contextmanager
def exclusive(lock):
    lock.parent.mkdir(parents=True, exist_ok=True)
    try:
        with lock.open('x', encoding='utf-8') as f:
            f.write(str(os.getpid()))
    except FileExistsError:
        raise Blocked('已有工作流锁：'+str(lock), '等待已有运行结束；若进程已退出，核对锁内 PID 后删除该锁文件再恢复。') from None
    try:
        yield
    finally:
        lock.unlink()


def template(mode, root):
    if mode=='release':
        runtime = root/('runtime' if (root/'runtime').is_dir() else 'private-packs/rwg-local-preview')
        return dict(schemaVersion=1, mode=mode, runtime=str(runtime))
    return dict(schemaVersion=1, mode=mode, environment=SUPPORTED_ENVIRONMENT, instance=None, pid=None,
                compilerCache=str(root/DEFAULT_CACHE), referenceSource=str(root/'reference/Amidst-GTNH'),
                rwg2Sources=None, rwg2Jar=None, mappings=None, coverageTargets=None, extraTargets=None)


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('command', choices=['init', 'check', 'plan', 'run', 'status'])
    parser.add_argument('--config', type=Path)
    parser.add_argument('--mode', choices=['release', 'refresh'], default='refresh')
    parser.add_argument('--probe-worker', action='store_true', help='只读检查 Worker；不附加采集器')
    parser.add_argument('--until', choices=STAGES)
    parser.add_argument('--resume', type=Path, help='恢复已有工作流目录；源码和输入必须一致')
    args = parser.parse_args(argv)
    try:
        if args.command=='status':
            if not args.resume:
                raise Blocked('status 需要 --resume 工作流目录')
            print(json.dumps(read(args.resume/'state.json'), ensure_ascii=False, indent=2))
            return 0
        if not args.config:
            raise Blocked('需要 --config 配置文件路径')
        if args.command=='init':
            if args.config.exists():
                raise Blocked('配置文件已存在，不会覆盖：'+str(args.config))
            save(args.config, template(args.mode, ROOT))
            print('已创建配置：'+str(args.config.resolve()))
            return 0
        c = load_config(args.config)
        if args.command=='plan':
            for step in steps(c):
                print(f"[{step['stage']}] {step['id']}: "+(' '.join(step['command']) if step['command'] else step['action']))
            return 0
        issues, executables = inspect(c, probe=args.probe_worker or args.command=='run')
        if issues:
            for reason, remedy in issues:
                print('需要处理：'+reason+'\n  '+remedy)
            return 2
        print('环境检查通过。'+('运行时复用模式；不重新采集或校准游戏。' if c['mode']=='release' else '输入版本及运行环境满足当前配方。'))
        if args.command=='check':
            return 0
        stamp = identity(c)
        base = ROOT/'artifacts/worldgen-workflow'
        if args.resume:
            run = args.resume.resolve()
            if not run.is_relative_to(base.resolve()) or run.is_symlink():
                raise Blocked('只能恢复本工作区 artifacts/worldgen-workflow 下的运行')
            state = read(run/'state.json')
            if state['identity'] != stamp:
                raise Blocked('源码、配置、实例或输入已改变，不能沿用之前的步骤', '请开始新运行；旧运行及日志会保留，适配器不能以旧校准记录继续发布。')
            work = run/'workspace'
            verify_workspace(work, state)
        else:
            run = base/(time.strftime('%Y%m%d-%H%M%S')+'-'+uuid.uuid4().hex[:8])
            run.mkdir(parents=True)
            work = prepare(ROOT, run, c)
            state = {'schemaVersion': 1, 'identity': stamp, 'workspaceSource': workspace_hash(work), 'status': 'ready', 'steps': {}}
            save(run/'state.json', state)
        print('独立工作目录：'+str(run), flush=True)
        lock = base/'capture.lock' if c['mode']=='refresh' else run/'run.lock'
        with exclusive(lock):
            execute(work, run, c, executables, state, args.until)
            if identity(c)['inputs'] != stamp['inputs'] or instance_hash(c) != stamp['instance']:
                state['status']='blocked'
                save(run/'state.json', state)
                raise Blocked('执行期间输入、实例配置或模组发生变化，产物不可用于发布', '保持输入和实例稳定后重新运行。')
        if state['status']=='complete':
            print('完成，部署包：'+str(work/'artifacts/chunkbase-gtnh-cloudflare.zip'))
        else:
            print('已完成指定阶段。继续：python tools/worldgen-workflow.py run --config "'+str(args.config)+'" --resume "'+str(run)+'"')
        return 0
    except (Blocked, OSError, ValueError, KeyError) as error:
        print('已停止：'+str(error)+'\n'+getattr(error, 'remedy', ''), file=sys.stderr)
        return 2


if __name__=='__main__':
    for stream in (sys.stdout, sys.stderr):
        if hasattr(stream, 'reconfigure'):
            stream.reconfigure(encoding='utf-8')
    raise SystemExit(main())
