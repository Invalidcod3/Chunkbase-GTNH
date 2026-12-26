import importlib.util
import io
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest
from contextlib import redirect_stderr
from unittest.mock import patch


ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT/'tools'))
spec = importlib.util.spec_from_file_location('rwg2_compiler', ROOT/'tools/compile-rwg2.py')
compiler = importlib.util.module_from_spec(spec)
spec.loader.exec_module(compiler)


class Rwg2CompilerTest(unittest.TestCase):
    def test_build_check_rejects_missing_dungeon_point_export(self):
        with tempfile.TemporaryDirectory() as directory:
            engine = Path(directory)/'selection.mjs'
            engine.write_text('export const configure = () => {};', 'utf-8')
            run = compiler.run

            def capture(args, **options):
                return run(args, capture_output=True, text=True, **options)

            with patch.object(compiler, 'run', side_effect=capture), self.assertRaises(subprocess.CalledProcessError) as failure:
                compiler.verify_dungeon_exports(engine)
            self.assertIn('Missing compiled RWG2 export: dungeonPointChunk', failure.exception.stderr)

    def test_missing_inputs_and_tools_are_reported_together_before_preparing_sources(self):
        with tempfile.TemporaryDirectory() as directory:
            base = Path(directory).resolve()
            cache = base/'offline cache'
            # A directory with the launcher's name is not a usable JAR.
            (cache/'apache-maven-3.9.9/boot/plexus-classworlds-2.8.0.jar').mkdir(parents=True)
            command = ['--sources', str(base/'src.jar'), '--cave-input', str(base/'caves.jar'),
                       '--native-jar', str(base/'native.jar'), '--mappings', str(base/'mcp'),
                       '--compiler-cache', str(cache)]
            for prepare_only in (False, True):
                with self.subTest(prepare_only=prepare_only):
                    errors = io.StringIO()
                    with (redirect_stderr(errors), patch.object(compiler, 'prepare') as prepare,
                          patch.object(compiler, 'run') as run, patch.object(compiler.shutil, 'which', return_value=None),
                          self.assertRaises(SystemExit) as failure):
                        compiler.main(command + (['--prepare-only'] if prepare_only else []))
                    self.assertEqual(failure.exception.code, 2)
                    prepare.assert_not_called()
                    run.assert_not_called()
                    message = errors.getvalue()
                    for path in (base/'src.jar', base/'caves.jar', base/'mcp/fields.csv', base/'mcp/methods.csv',
                                 cache/'apache-maven-3.9.9/boot/plexus-classworlds-*.jar',
                                 cache/'repository/org/ow2/asm/asm-tree/9.8/asm-tree-9.8.jar'):
                        self.assertIn(str(path), message)
                    self.assertIn('Missing command on PATH: javac', message)
                    for full_build_input in (str(base/'native.jar'), 'teavm-maven-plugin-0.15.0.jar', 'Missing command on PATH: node'):
                        self.assertEqual(full_build_input in message, not prepare_only)

    def test_repaired_cache_reuses_the_launcher_found_during_preflight(self):
        with tempfile.TemporaryDirectory() as directory:
            base = Path(directory).resolve()
            for path in compiler.Rwg2CompilerCache(base).missing_files():
                path.parent.mkdir(parents=True, exist_ok=True)
                if '*' not in path.name:
                    path.touch()
            launcher = base/'apache-maven-3.9.9/boot/plexus-classworlds-2.8.0.jar'
            launcher.touch()
            cache = compiler.Rwg2CompilerCache(base)
            self.assertEqual(cache.launcher, launcher)
            self.assertEqual(cache.missing_files(), [])
            cache.asm_jars[0].unlink()
            self.assertEqual(cache.missing_files(), [base/'repository/org/ow2/asm/asm/9.8/asm-9.8.jar'])

    def test_map_column_requires_both_reviewed_bookkeeping_blocks(self):
        source = '''class ChunkGeneratorRealistic {
    void getNewNoise(RealisticBiomeBase biomes[], int stride) {
        for (j = 0; j < 16; j += stride) {
            BOOKKEEPING
            applyHeight(j);
        }
    }
    public void carveMountainChainRivers() {
        for (int localX = 0; localX < 16; localX++) { continue; }
    }
}'''
        block = 'if (l == 312) { recordColumn(j); }'
        reviewed = source.replace('BOOKKEEPING', block + '\n' + block)
        adapted = compiler.map_column_methods(reviewed)
        self.assertEqual(adapted.count('applyHeight(j);'), 2)
        self.assertEqual(adapted.count('recordColumn(j);'), 2)
        for count in (0, 1, 3):
            with self.subTest(count=count):
                changed = source.replace('BOOKKEEPING', '\n'.join([block] * count))
                with self.assertRaisesRegex(ValueError, f'mapColumnNoise .*expected 2, found {count}'):
                    compiler.map_column_methods(changed)

    def test_rebuilding_one_pack_preserves_registry_and_profile_bytes(self):
        registry = (ROOT/'dist/packs/registry.json').read_bytes()
        for pack in ('rwg2', 'rwg2-209'):
            with self.subTest(pack=pack), tempfile.TemporaryDirectory() as directory:
                root = Path(directory)
                output = root/'dist/packs'/pack
                output.mkdir(parents=True)
                (root/'dist/data').mkdir()
                village = Path('dist/data/village-profile.json')
                (root/village).write_bytes((ROOT/village).read_bytes())
                target = root/'dist/packs/registry.json'
                target.write_bytes(registry)
                profile = json.loads((compiler.ADAPTER/'profile.json').read_bytes())
                if pack == 'rwg2-209':
                    profile.update(json.loads((compiler.ADAPTER/'version-2.0.9.json').read_bytes()))
                expected = (ROOT/'dist/packs'/pack/'profile.json').read_bytes()
                data = json.loads(expected)
                with patch.object(compiler, 'ROOT', root):
                    compiler.package_profile(profile, list(map(int,data['keys'])), data['spawn']['blocks'], output)
                self.assertEqual(target.read_bytes(), registry)
                self.assertEqual((output/'profile.json').read_bytes(), expected)

    def test_unmatched_biome_id_stops_before_writing_the_pack(self):
        with tempfile.TemporaryDirectory() as directory:
            output = Path(directory)
            with patch.object(compiler, 'ROOT', output):
                with self.assertRaisesRegex(ValueError, 'biome IDs .*expected 1, found 0'):
                    compiler.package_profile({'biomes': []}, [42], {}, output)
            self.assertEqual(list(output.iterdir()), [])


if __name__ == '__main__':
    unittest.main()
