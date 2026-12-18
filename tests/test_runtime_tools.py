import importlib.util
import io
import json
from pathlib import Path
import subprocess
import tempfile
import unittest
from unittest.mock import MagicMock, patch

ROOT=Path(__file__).resolve().parents[1]


def module(name):
    spec=importlib.util.spec_from_file_location(name,ROOT/'tools'/f'{name}.py')
    result=importlib.util.module_from_spec(spec);spec.loader.exec_module(result)
    return result


class RuntimeToolsTest(unittest.TestCase):
    def test_preview_and_release_use_the_same_calibrated_inputs_for_views(self):
        builder = module('build-rwg-preview')
        inputs = json.loads((ROOT/'tools/view-profile.json').read_text(encoding='utf-8'))
        self.assertEqual(len(inputs), len(set(inputs)))
        with tempfile.TemporaryDirectory() as directory:
            folder = Path(directory)
            for name in inputs:
                path = folder/name
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_bytes((name+'\r\n').encode('utf-8'))
            profile = builder.view_profile_id(folder)
            result = subprocess.run(['node', '--input-type=module', '-e', """
                import {viewProfileId} from './tools/release-runtime.mjs';
                const options={resources:true,surface:true,endAsteroids:true,twilight:true,dungeons:true,space:true};
                console.log(await viewProfileId(options,file=>Buffer.from(file+'\\n')));
            """], cwd=ROOT, check=True, text=True, capture_output=True)
            self.assertEqual(profile, result.stdout.strip())
            (folder/'environment.json').write_bytes(b'{"dimensionIds":{"moon":77}}')
            self.assertNotEqual(profile, builder.view_profile_id(folder))

    def test_alpha_build_rejects_missing_or_inactive_dungeon_sampling(self):
        compiler = module('compile-spawn')
        run = compiler.run
        engine_source = '''
            export function configureSeed() {}
            export function structureBlocks() { return new Uint8Array(65536); }
            export function surfaceBlocks() {}
        '''
        with tempfile.TemporaryDirectory() as directory, patch.object(
            compiler, 'run', side_effect=lambda args: run(args, capture_output=True, text=True)
        ):
            engine = Path(directory)/'selection.mjs'
            for sampler, message in [
                ('', 'Missing compiled Alpha export: dungeonPointChunk'),
                ('()=>255', 'Missing Alpha cave reach'),
                ('()=>undefined', 'Invalid direct Alpha material'),
                ('(x,y)=>y===63 ? undefined : -1', 'Invalid direct Alpha material'),
            ]:
                with self.subTest(sampler=sampler):
                    export = f'export const dungeonPointChunk=()=>({{sample:{sampler}}});' if sampler else ''
                    engine.write_text(engine_source + export, 'utf-8')
                    with self.assertRaises(subprocess.CalledProcessError) as failure:
                        compiler.verify_dungeon_exports(engine, air_id=1, generate_caves=True)
                    self.assertIn(message, failure.exception.stderr)

    def test_preview_installs_the_exact_calibrated_resource_profile(self):
        builder = module('build-rwg-preview')
        with tempfile.TemporaryDirectory() as directory, patch.object(builder, 'ROOT', Path(directory)):
            session = Path('private-packs/runtime-session')
            folder = Path(directory)/session
            folder.mkdir(parents=True)
            base, enriched = folder/'resource-profile.json', folder/'resource-preview-profile.json'
            base.write_bytes(b'{"weight":1}')
            enriched.write_bytes(b'{"weight":1,"generation":{}}')
            hashes = {(session/base.name).as_posix(): builder.digest(base)}
            validation = {'hashes': hashes}
            self.assertEqual(builder.calibrated_resource_bytes(validation), base.read_bytes())
            (folder/'ore-generation').mkdir()
            with self.assertRaisesRegex(ValueError, 'needs calibration'):
                builder.calibrated_resource_bytes(validation)
            hashes[(session/enriched.name).as_posix()] = builder.digest(enriched)
            self.assertEqual(builder.calibrated_resource_bytes(validation), enriched.read_bytes())
            enriched.write_bytes(base.read_bytes())
            with self.assertRaisesRegex(ValueError, 'differs from its calibration'):
                builder.calibrated_resource_bytes(validation)

    def test_resource_capture_uses_catalog_when_hello_rejects_extended_biome_ids(self):
        capture = module('capture-resources')
        client, builder = MagicMock(), MagicMock()
        client.query.side_effect = lambda _, command: {
            'hello': {'ok': False, 'protocol': 21, 'error': 'runtime biome id is outside the Minecraft 1.7 range: 300'},
            'prospecting_catalog': {'ok': True, 'protocol': 21},
        }[command]
        with tempfile.TemporaryDirectory(dir=ROOT/'.test-work') as directory:
            root = Path(directory)
            output = root/'private-packs/runtime-session'
            output.mkdir(parents=True)
            (output.parent/'live-capture.properties').write_text('helper=helper.jar\nmode=observed\noutput=initial\n', 'utf-8')
            for name in ('resource-profile.json', 'surface-structure-profile.json', 'asteroid-profile.json', 'asteroid-oracle.json'):
                (output/name).write_text('{}', 'utf-8')
            with (
                patch.object(capture, 'ROOT', root),
                patch.object(capture, 'module', side_effect=[client, builder]),
                patch.object(capture.subprocess, 'run') as attach,
            ):
                capture.capture(root/'instance', 42)
            client.query.assert_called_once_with(root/'instance', 'prospecting_catalog')
            builder.build.assert_called_once_with()
            attach.assert_called_once()
            self.assertTrue((output/'resource-capture-receipt.json').is_file())

    def test_query_preserves_dimension_full_seed_and_read_only_boundary(self):
        client=module('worker-query')
        with tempfile.TemporaryDirectory(dir=ROOT/'.test-work') as directory:
            config=Path(directory)/'config';config.mkdir()
            (config/'amidstgtnhworker.cfg').write_text('S:token=test-secret\n','utf-8')
            connection=MagicMock();connection.__enter__.return_value=connection
            connection.makefile.return_value=io.BytesIO(b'{"ok":true,"token":"test-secret","nested":{"token":"test-secret"}}\n')
            with patch.object(client.socket,'create_connection',return_value=connection):
                result=client.query(directory,'prospecting',9007199254740993,dimension=-1,marker_mode='FLUID',width=512,height=512)
            request=json.loads(connection.sendall.call_args.args[0])
            self.assertEqual((request['dimension'],request['seed'],request['markerMode']),(-1,9007199254740993,'FLUID'))
            self.assertNotIn('test-secret',json.dumps(result))
            for command in ['import_waypoints','delete','']:
                with self.assertRaises(ValueError):client.query(directory,command)
            with self.assertRaises(ValueError):client.query(directory,'prospecting',width=513)

    def test_calibration_rejects_save_records_and_keeps_completed_cases(self):
        collector=module('collect-calibration')
        with tempfile.TemporaryDirectory(dir=ROOT/'.test-work') as directory:
            output=Path(directory)/'result.json'
            cases=[{'id':'catalog','command':'prospecting_catalog'},{'id':'fluid','command':'prospecting','seed':'9007199254740993'}]
            replies=[{'ok':True},{'ok':True,'prospecting':{'deposits':[{'source':'CURRENT/INITIAL','currentAmounts':[True]}]}}]
            with patch.object(collector.client,'query',side_effect=replies):
                with self.assertRaisesRegex(ValueError,'Save records'):collector.collect('unused',{'schemaVersion':1,'cases':cases},output)
            result=json.loads(output.read_text('utf-8'))
            self.assertFalse(result['complete']);self.assertEqual(result['failedCase'],'fluid');self.assertEqual(len(result['cases']),1)
            with patch.object(collector.client,'query',return_value={'ok':True}) as request:
                result=collector.collect('unused',{'schemaVersion':1,'cases':cases},output)
                self.assertTrue(result['complete']);self.assertEqual(request.call_args.kwargs['seed'],9007199254740993)
            with self.assertRaises(ValueError):collector.collect('unused',{'schemaVersion':1,'cases':[{'id':'bad','command':'import_waypoints'}]},output)

    def test_inspect_hodgepodge_mineshaft_setting(self):
        inspector=module('inspect-environment')
        with tempfile.TemporaryDirectory() as directory:
            config=Path(directory)/'config';config.mkdir()
            settings=config/'hodgepodge.cfg'
            for value in ('true','false'):
                settings.write_text(f'  B:fastRandom={value}\nB:unrelatedBiome=true\n','utf-8')
                report=inspector.collect(directory)
                self.assertEqual(report['selectedSettings']['hodgepodge.cfg'],[f'B:fastRandom={value}'])

    def test_probe_requires_successful_protocol_response(self):
        inspector=module('inspect-environment')
        with tempfile.TemporaryDirectory(dir=ROOT/'.test-work') as directory:
            config=Path(directory)/'config';config.mkdir()
            (config/'amidstgtnhworker.cfg').write_text('S:token=test-secret\n','utf-8')
            connection=MagicMock();connection.__enter__.return_value=connection
            connection.makefile.return_value=io.BytesIO(b'{"ok":false,"error":"unsupported protocol"}\n')
            with patch.object(inspector.socket,'create_connection',return_value=connection):
                result=inspector.collect(directory,True)
            self.assertFalse(result['worker']['available'])
            request=json.loads(connection.sendall.call_args.args[0])
            self.assertEqual(request['protocol'],21)
            self.assertNotIn('test-secret',json.dumps(result))

    def test_restore_accepts_qt_quoting_and_preserves_unrelated_settings(self):
        helper=module('prepare-runtime-capture')
        with tempfile.TemporaryDirectory(dir=ROOT/'.test-work') as directory:
            helper.ROOT=Path(directory)
            folder=helper.ROOT/'private-packs/runtime-session';folder.mkdir(parents=True)
            instance=helper.ROOT/'instance';instance.mkdir()
            cfg=instance/'instance.cfg'
            cfg.write_text('[General]\nOverrideJavaArgs=true\nJvmArgs="-javaagent:test.jar=out"\nMemory=6144\n','utf-8')
            state={'instance':str(instance),'original':{'OverrideJavaArgs':'false','JvmArgs':''},'temporary':{'OverrideJavaArgs':'true','JvmArgs':'-javaagent:test.jar=out'}}
            (folder/'launcher-restore.json').write_text(json.dumps(state),'utf-8')
            helper.restore()
            restored=cfg.read_text('utf-8')
            self.assertIn('OverrideJavaArgs=false\nJvmArgs=\n',restored)
            self.assertIn('Memory=6144',restored)


if __name__=='__main__':unittest.main()
