import importlib.util
import io
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT/'tools'))
spec = importlib.util.spec_from_file_location('worldgen_workflow', ROOT/'tools/worldgen-workflow.py')
workflow = importlib.util.module_from_spec(spec)
spec.loader.exec_module(workflow)


def step(name, stage='capture', output=None):
    return dict(id=name, stage=stage, command=['{python}', name], outputs=[output] if output else [], action=None, help='核对输入和适配器')


class WorkflowTest(unittest.TestCase):
    def setUp(self):
        scratch = ROOT/'.test-work/workflow-tests'
        scratch.mkdir(parents=True, exist_ok=True)
        self.temp = tempfile.TemporaryDirectory(dir=scratch)
        self.addCleanup(self.temp.cleanup)
        self.base = Path(self.temp.name)
        self.run = self.base/'运行 空格'
        self.work = self.run/'workspace'
        self.work.mkdir(parents=True)
        self.state = {'steps': {}, 'status': 'ready'}
        self.executables = {'python': sys.executable, 'node': 'node', 'java': 'java'}
        self.config = {'mode': 'release'}

    def test_config_relative_paths_and_unknown_options(self):
        config = self.base/'配置.json'
        workflow.save(config, dict(schemaVersion=1, mode='release', runtime='函数包'))
        self.assertEqual(workflow.load_config(config)['runtime'], str(self.base/'函数包'))
        workflow.save(config, dict(schemaVersion=1, mode='release', shell='echo unreviewed'))
        with self.assertRaisesRegex(workflow.Blocked, '未知配置'):
            workflow.load_config(config)

    def test_full_recipe_has_required_order_and_no_optional_pack_loss(self):
        steps = workflow.steps({'mode':'refresh'})
        stages = [workflow.STAGES.index(s['stage']) for s in steps]
        self.assertEqual(stages, sorted(stages))
        self.assertEqual(len(steps), len({s['id'] for s in steps}))
        ids = [s['id'] for s in steps]
        for name in ['capture-rwg', 'capture-resources', 'compile-twilight', 'compile-rwg2', 'calibrate-resources', 'calibrate-extra', 'verify-release']:
            self.assertIn(name, ids)
        assemble = next(s['command'] for s in steps if s['id']=='assemble-runtime')
        for flag in ['--resources','--twilight','--surface','--asteroids','--dungeons','--space']:
            self.assertIn(flag, assemble)
        self.assertIn('--native-jar', next(s['command'] for s in steps if s['id']=='compile-rwg2'))
        self.assertTrue(all(s['stage']=='package' for s in workflow.steps({'mode':'release'})))

    def test_all_recipe_commands_refer_to_existing_scripts(self):
        for mode in ['release', 'refresh']:
            for item in workflow.steps({'mode':mode}):
                for arg in item['command'] or []:
                    if arg.startswith('tools/') and arg.endswith(('.py', '.mjs')):
                        self.assertTrue((ROOT/arg).is_file(), item['id']+': '+arg)

    def test_dry_plan_does_not_probe_or_start_processes(self):
        config = self.base/'config.json'
        workflow.save(config, dict(schemaVersion=1, mode='refresh'))
        with patch.object(workflow, 'inspect') as inspect, patch.object(workflow.subprocess, 'Popen') as process, patch('sys.stdout', new=io.StringIO()):
            self.assertEqual(workflow.main(['plan', '--config', str(config)]), 0)
        inspect.assert_not_called()
        process.assert_not_called()
        self.assertEqual(list(self.work.iterdir()), [])

    def test_unknown_environment_stops_before_worker_probe(self):
        config = workflow.template('refresh', ROOT)
        config['environment'] = 'GTNH future'
        with patch.object(workflow, 'module') as worker:
            issues, _ = workflow.inspect(config, probe=True)
        worker.assert_not_called()
        self.assertTrue(any('尚未审查' in message for message, _ in issues))
        self.assertTrue(any('pid' in message for message, _ in issues))

    def test_missing_runtime_is_reported_without_packaging(self):
        issues, _ = workflow.inspect({'mode':'release','runtime':str(self.base/'missing')})
        self.assertTrue(any('runtime' in message for message, _ in issues))
        self.assertFalse(any('编译缓存' in message for message, _ in issues))

    def test_refresh_reports_missing_files_in_configured_compiler_cache(self):
        cache = self.base/'离线 缓存'
        mappings = self.base/'mcp'
        mappings.mkdir()
        (mappings/'fields.csv').touch()
        config = {**workflow.template('refresh', ROOT), 'compilerCache':str(cache), 'mappings':str(mappings)}
        issues, _ = workflow.inspect(config)
        reasons = '\n'.join(reason for reason, _ in issues)
        for path in (cache/'apache-maven-3.9.9/boot/plexus-classworlds-*.jar',
                     cache/'repository/org/ow2/asm/asm-commons/9.8/asm-commons-9.8.jar',
                     cache/'repository/org/teavm/teavm-maven-plugin/0.15.0/teavm-maven-plugin-0.15.0.jar',
                     mappings/'methods.csv'):
            self.assertIn(str(path), reasons)
        self.assertNotIn(str(mappings/'fields.csv'), reasons)

    @unittest.skipUnless(sys.platform=='win32', 'Windows JVM attach path constraint')
    def test_refresh_reports_windows_attach_path_limit_before_capture(self):
        workflow.copy_tree(ROOT/'tools/rwg2-compiler/profile.json', self.work/'tools/rwg2-compiler/profile.json')
        config = workflow.template('refresh', self.work)
        with patch.object(workflow, 'module') as worker:
            issues, _ = workflow.inspect(config, root=self.work, probe=True)
        self.assertTrue(any('非 ASCII 路径' in reason for reason, _ in issues))
        worker.assert_not_called()

    def test_complete_outputs_are_checked_before_resume(self):
        recipe = [step('one', output='one.json'), step('two', 'package', 'two.json')]
        called = []
        def runner(command, work, log, secrets):
            called.append(command[-1])
            workflow.save(work/(command[-1]+'.json'), {'complete':True})
        with patch.object(workflow, 'steps', return_value=recipe):
            workflow.execute(self.work, self.run, self.config, self.executables, self.state, 'capture', runner)
            self.assertEqual(self.state['status'], 'stopped')
            workflow.execute(self.work, self.run, self.config, self.executables, self.state, runner=runner)
            self.assertEqual(called, ['one', 'two'])
            self.assertEqual(self.state['status'], 'complete')
            workflow.save(self.work/'one.json', {'complete':True,'changed':True})
            with self.assertRaisesRegex(workflow.Blocked, '产物发生变化'):
                workflow.execute(self.work, self.run, self.config, self.executables, self.state, runner=runner)
            self.assertEqual(self.state['status'], 'blocked')

    def test_incomplete_capture_never_reaches_packaging_and_retry_keeps_evidence(self):
        recipe = [step('capture', output='result.json'), step('publish', 'package')]
        called = []
        def failed(command, work, log, secrets):
            called.append(command[-1])
            workflow.save(work/'result.json', {'complete':False})
        def repaired(command, work, log, secrets):
            called.append(command[-1])
            if command[-1]=='capture':
                self.assertFalse((work/'result.json').exists())
                workflow.save(work/'result.json', {'complete':True})
        with patch.object(workflow, 'steps', return_value=recipe):
            with self.assertRaisesRegex(workflow.Blocked, '不完整'):
                workflow.execute(self.work, self.run, self.config, self.executables, self.state, runner=failed)
            self.assertEqual(called, ['capture'])
            self.assertEqual(workflow.read(self.run/'state.json')['status'], 'blocked')
            workflow.execute(self.work, self.run, self.config, self.executables, self.state, runner=repaired)
        self.assertEqual(called, ['capture','capture','publish'])
        prior = list((self.run/'failed-outputs').rglob('result.json'))
        self.assertEqual(len(prior), 1)
        self.assertFalse(workflow.read(prior[0])['complete'])

    def test_zero_exit_without_expected_output_is_failure(self):
        with patch.object(workflow, 'steps', return_value=[step('missing', output='missing.json')]):
            with self.assertRaisesRegex(workflow.Blocked, '未产生'):
                workflow.execute(self.work, self.run, self.config, self.executables, self.state, runner=lambda *args: None)

    def test_argument_arrays_preserve_unicode_spaces_and_shell_characters(self):
        value = '中文 空格 & $(echo bad) `test`'
        log = io.StringIO()
        workflow.run_command([sys.executable, '-c', 'import sys;print(sys.argv[1]);print("private-secret")', value], self.work, log, ['private-secret'])
        self.assertIn(value, log.getvalue())
        self.assertNotIn('private-secret', log.getvalue())
        self.assertIn('[redacted]', log.getvalue())
        with self.assertRaises(workflow.Blocked):
            workflow.run_command([sys.executable, '-c', 'raise SystemExit(7)'], self.work, io.StringIO())

    def test_lock_prevents_concurrent_run_and_releases_on_failure(self):
        lock = self.run/'run.lock'
        with self.assertRaises(ValueError):
            with workflow.exclusive(lock):
                with self.assertRaises(workflow.Blocked):
                    with workflow.exclusive(lock):
                        self.fail('duplicate lock accepted')
                raise ValueError('test interruption')
        self.assertFalse(lock.exists())

    def test_snapshot_excludes_private_capture_and_old_outputs(self):
        source = self.base/'source'
        for name in workflow.SOURCE_DIRS:
            (source/name).mkdir(parents=True)
            (source/name/'example.txt').write_text(name)
        for name in workflow.SOURCE_FILES:
            (source/name).write_text(name)
        (source/'private-packs').mkdir()
        (source/'private-packs/stale.json').write_text('old')
        runtime = self.base/'runtime'
        (runtime/'packs').mkdir(parents=True)
        (runtime/'packs/registry.json').write_text('{}')
        for name in ['environment.json', 'build-info.json', 'display-revision.json', 'cpu-optimization.json']:
            (runtime/name).write_text('{}')
        (runtime/'retained').mkdir()
        (runtime/'retained.json').write_text('{}')
        (runtime/'retained/app.js').write_text('export {}')
        deployed = source/'artifacts/deployed'
        deployed.mkdir(parents=True)
        (deployed/'index.html').write_text('live')
        (source/'artifacts/release-report.json').write_text('{}')
        work = workflow.prepare(source, self.base/'new-run', dict(mode='release',runtime=str(runtime)))
        self.assertEqual((work/'artifacts/deployed/index.html').read_text(), 'live')
        self.assertFalse((work/'artifacts/release-report.json').exists())
        state = {'workspaceSource': workflow.workspace_hash(work)}
        (work/'artifacts/deployed/index.html').write_text('modified')
        with self.assertRaises(workflow.Blocked):
            workflow.verify_workspace(work,state)
        other = workflow.prepare(source, self.base/'override', dict(mode='release',runtime=str(runtime),previousDeploy=str(deployed)))
        self.assertFalse((other/'artifacts/deployed').exists())
        (deployed/'index.html').unlink()
        with self.assertRaisesRegex(workflow.Blocked, 'index.html'):
            workflow.prepare(source, self.base/'bad-deployment', dict(mode='release',runtime=str(runtime)))
        self.assertFalse((work/'private-packs/stale.json').exists())
        self.assertTrue((work/'runtime/packs/registry.json').exists())
        self.assertTrue((work/'runtime/retained.json').exists())
        self.assertEqual((work/'runtime/retained/app.js').read_text(), 'export {}')
        (work/'dist/example.txt').write_text('changed')
        self.assertEqual((source/'dist/example.txt').read_text(), 'dist')

    def test_input_or_code_change_changes_resume_identity(self):
        for name in workflow.SOURCE_DIRS:
            (self.work/name).mkdir()
        for name in workflow.SOURCE_FILES:
            (self.work/name).write_text(name)
        runtime = self.base/'runtime'
        runtime.mkdir()
        (runtime/'pack.js').write_text('before')
        config = dict(mode='release',runtime=str(runtime))
        deployed = self.work/'artifacts/deployed'
        deployed.mkdir(parents=True)
        (deployed/'index.html').write_text('first')
        original = workflow.identity(config,self.work)
        (deployed/'index.html').write_text('next')
        self.assertNotEqual(original,workflow.identity(config,self.work))
        before = workflow.identity(config,self.work)
        (runtime/'pack.js').write_text('after')
        self.assertNotEqual(before,workflow.identity(config,self.work))
        after = workflow.identity(config,self.work)
        (self.work/'tools/adapter.py').write_text('changed adapter')
        self.assertNotEqual(after,workflow.identity(config,self.work))

    def test_isolated_source_edits_require_new_run(self):
        (self.work/'tools').mkdir()
        adapter = self.work/'tools/adapter.py'
        adapter.write_text('before')
        state = {'workspaceSource': workflow.workspace_hash(self.work)}
        workflow.verify_workspace(self.work, state)
        adapter.write_text('after')
        with self.assertRaisesRegex(workflow.Blocked, '源码已改变'):
            workflow.verify_workspace(self.work, state)


if __name__=='__main__':
    unittest.main()
