"""Reviewed recipes for the worldgen workflow; no shell commands or hash acceptance."""
STAGES = ('capture', 'compile', 'calibrate', 'package')
SESSION = 'private-packs/runtime-session/'


def steps(config):
    result = []

    def add(stage, name, command=None, outputs=(), action=None, help=''):
        result.append(dict(stage=stage, id=name, command=command, outputs=list(outputs), action=action, help=help))

    def py(stage, name, script, *args, outputs=(), help=''):
        add(stage, name, ['{python}', 'tools/'+script+'.py', *args], outputs,
            help=help or '检查 tools/'+script+'.py 的输入路径、版本和对应 Java 采集/编译实现；具体错误见本步骤日志。')

    def js(stage, name, script, *args, outputs=(), help=''):
        add(stage, name, ['{node}', 'tools/'+script+'.mjs', *args], outputs,
            help=help or '检查 tools/'+script+'.mjs 的输入与校验结果；具体错误见本步骤日志。')

    def collect(name, plan, output=None):
        py('calibrate', 'collect-'+name, 'collect-calibration', '--instance', '{instance}',
           '--plan', plan, '--output', SESSION+(output or name+'-reference.json'),
           outputs=[SESSION+(output or name+'-reference.json')],
           help='核对 Worker 协议、维度 ID 和查询计划；不完整或来自存档的结果不能作为校准样本。')

    if config['mode'] == 'refresh':
        add('capture', 'worker-identity', outputs=[SESSION+'hello.json', SESSION+'space-hello.json'], action='hello',
            help='全量采集链目前要求 Worker 协议 21；协议变化须一起适配采集器和校准器。')
        py('capture', 'capture-agent', 'build-profile-agent')
        add('capture', 'capture-rwg', outputs=['private-packs/live-isolated/capture-result.json', SESSION+'active-profile.json'], action='capture-rwg',
            help='检查 tools/worldgen-compiler/LiveCaptureObserved.java 与 runtime-profile.json；多个初始化配置不能自动选择。')
        py('capture', 'capture-resources', 'capture-resources', '--instance', '{instance}', '--pid', '{pid}',
           outputs=[SESSION+n for n in ['resource-profile.json', 'resource-capture-receipt.json', 'surface-structure-profile.json', 'asteroid-profile.json', 'asteroid-oracle.json', 'terrain-profile.json', 'terrain-input.jar', 'cave-oracle.json']],
           help='检查 ResourceCapture.java、SurfaceStructureCapture.java、TerrainCapture.java 的字段和 Worker 队列接口。')
        py('capture', 'capture-asteroid-resources', 'capture-asteroid-resources', '--instance', '{instance}', '--pid', '{pid}',
           outputs=[SESSION+'asteroid-resource-profile.json', SESSION+'asteroid-resource-receipt.json', SESSION+'asteroid-resource-oracle.json'])
        for name, outputs in [
            ('space', ['private-packs/space-input/profile.json', 'private-packs/space-input/input.jar']),
            ('uniform', ['private-packs/uniform-input/profile.json']),
            ('spawn', [SESSION+'spawn-runtime-profile.json', SESSION+'spawn-profile.json'])]:
            py('capture', 'build-'+name+'-capture', 'build-'+name+'-capture')
            add('capture', 'capture-'+name, ['{java}', '--add-modules', 'jdk.attach', '-cp', 'artifacts/profile-agent',
                'AttachCapture', '{pid}', '{work}/artifacts/profile-agent/amidst-capture-entry.jar',
                '{work}/.test-work/'+name+'-capture/capture.properties'], outputs,
                help='检查对应 '+name+' 采集器；核对所选 JVM 和初始化后的生成器，查看 capture-error.txt。')
        add('compile', 'extract-rwg', outputs=['private-packs/rwg-live-extraction.zip', SESSION+'extraction-report.json'], action='extract-rwg',
            help='检查 export-runtime.py 的依赖报告及 RWG 适配器。歧义类、缺失入口或损坏 JAR 必须先处理。')
        py('compile', 'compile-rwg', 'compile-worldgen', '--input', 'private-packs/rwg-live-extraction.zip',
           '--adapter-profile', 'tools/worldgen-compiler/runtime-profile.json', '--runtime-profile', SESSION+'active-profile.json',
           outputs=['private-packs/rwg-terrain-browser/selection.js', 'private-packs/rwg-terrain-browser/manifest.json'],
           help='核对 runtime-profile.json、surface-adapter-profile.json 及 terrain-profile.py；不要仅替换哈希绕过检查。')
        for name in ['twilight', 'caves', 'space', 'spawn']:
            folder = 'cave' if name == 'caves' else name
            py('compile', 'compile-'+name, 'compile-'+name, outputs=['private-packs/'+folder+'-browser/selection.js'],
               help='核对 generation-adapters.json、space-compiler/accepted-inputs.json 及对应 compile 脚本中的字段/算法。')
        py('compile', 'compile-rwg2', 'compile-rwg2', '--sources', '{rwg2Sources}', '--native-jar', '{rwg2Jar}',
           '--mappings', '{mappings}', '--cave-input', SESSION+'terrain-input.jar',
           outputs=['dist/packs/rwg2/selection.js', 'dist/packs/rwg2/provenance.json'],
           help='核对 rwg2-compiler/profile.json、适配源码和 MCP 映射；源码/JAR 变更需重新审查，保留原始 JAR 对照。')
        py('compile', 'prepare-uniform', 'prepare-uniform-profile', outputs=['private-packs/uniform-browser/profile.json'])
        # Coverage plans are reviewed inputs, never silently carried over from old captures.
        for name in ['coverage', 'extra']:
            py('calibrate', 'collect-rwg-'+name, 'collect-rwg-reference', '--instance', '{instance}',
               '--targets', '{'+name+'Targets}', '--output', SESSION+'worker-'+name+'-reference.json',
               outputs=[SESSION+'worker-'+name+'-reference.json'])
        for script in ['verify-terrain', 'verify-rwg-villages']:
            report = 'jvm-validation.json' if script=='verify-terrain' else 'village-validation.json'
            js('calibrate', script, script, outputs=['private-packs/rwg-terrain-browser/'+report])
        for suffix in ['coverage', 'extra']:
            for sparse in [False, True]:
                js('calibrate', 'calibrate-rwg-'+suffix+('-sparse' if sparse else ''), 'calibrate-rwg',
                   '--terrain', '--'+suffix, *(['--sparse'] if sparse else []),
                   outputs=[SESSION+('sparse-' if sparse else '')+'terrain-'+suffix+'-calibration.json'])
        for name in ['resource', 'surface', 'twilight', 'dungeon', 'asteroid', 'space', 'navigation']:
            plans = ['asteroid-structure', 'spawn'] if name=='navigation' else ['space', 'space-biome', 'space-special'] if name=='space' else [name]
            js('calibrate', 'plan-'+name, 'plan-'+name+'-calibration', outputs=[SESSION+p+'-plan.json' for p in plans])
        for name in ['resource', 'surface', 'twilight', 'dungeon', 'asteroid', 'space', 'space-biome', 'space-special', 'asteroid-structure', 'spawn']:
            collect(name, SESSION+name+'-plan.json')
        collect('remaining', 'tools/calibration-plan.json')
        for name in ['ross-alias', 'deep-dark-alias']:
            # Resolve live IDs instead of assuming the historical numeric values.
            add('calibrate', 'collect-'+name, outputs=[SESSION+name+'-reference.json'], action=name,
                help='核对 space-biome-aliases.json 与游戏实际群系 ID；变更后重新检查别名映射。')
        js('calibrate', 'prepare-space', 'prepare-space-profile', outputs=['private-packs/space-browser/runtime-profile.json', 'private-packs/space-browser/biomes.json'],
           help='核对 tools/space-biome-aliases.json 的实际对象与群系 ID；不自动接受新的 profile 哈希。')
        for name in ['resources', 'surface-structures', 'twilight', 'dungeons', 'asteroids', 'asteroid-resources', 'live-structures', 'extra', 'uniform', 'spawn']:
            report = {'resources':'resource', 'dungeons':'dungeon', 'asteroids':'asteroid', 'asteroid-resources':'asteroid-resource'}.get(name, name)
            js('calibrate', 'calibrate-'+name, 'calibrate-'+name,
               outputs=[SESSION+report+'-validation.json'],
               help='存在数值不一致：比较本次参考样本和浏览器输出，修复适配器后重新采集/编译；禁止忽略校准失败。')
        py('package', 'assemble-runtime', 'build-rwg-preview', '--resources', '--surface', '--asteroids', '--twilight', '--dungeons', '--space',
           outputs=['private-packs/rwg-local-preview/build-info.json', 'private-packs/rwg-local-preview/packs/registry.json'],
           help='组装器要求所有报告和代码哈希一致；报告过期时重新校准，不可复制旧报告覆盖。')
    add('package', 'regression-tests', ['{node}', '--test', '{tests}'])
    if config['mode']=='refresh':
        js('package', 'export-test-agent', 'build-agent', outputs=['artifacts/capture-agent/amidst-runtime-capture.jar'])
        add('package', 'python-tests', ['{python}', '-m', 'unittest', 'discover', '-s', 'tests', '-p', 'test_*.py'])
    else:
        # JVM integration tests require freshly compiled capture helpers and ASM;
        # those belong to refresh. A source release needs only Python and Node.
        for name in ['runtime_tools', 'worldgen_workflow']:
            add('package', 'python-'+name, ['{python}', '-m', 'unittest', 'discover', '-s', 'tests', '-p', 'test_'+name+'.py'])
    js('package', 'build-release', 'build-release', '--runtime-dir', 'private-packs/rwg-local-preview' if config['mode']=='refresh' else 'runtime',
       *(['--previous-deploy', '{previousDeploy}'] if config.get('previousDeploy') else []),
       outputs=['artifacts/chunkbase-gtnh-cloudflare.zip', 'artifacts/chunkbase-gtnh-source.zip', 'artifacts/RELEASE-SHA256SUMS.txt', 'artifacts/release-report.json'],
       help='检查完整函数包、环境标识和入口模块；基础 dist 不能代替完整运行时。')
    js('package', 'verify-release', 'verify-release')
    return result
