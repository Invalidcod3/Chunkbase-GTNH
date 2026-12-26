"""Pinned files used by the offline RWG2 compiler and its workflow preflight."""
from pathlib import Path


DEFAULT_CACHE = Path('.test-work/noise-compiler')
MAVEN_DIR = 'apache-maven-3.9.9'
MAPPING_FILES = ('fields.csv', 'methods.csv')


class Rwg2CompilerCache:
    def __init__(self, directory):
        directory = Path(directory).resolve()
        self.maven = directory / MAVEN_DIR
        self.repository = directory / 'repository'
        launchers = (self.maven / 'boot').glob('plexus-classworlds-*.jar')
        self.launcher = next((path for path in launchers if path.is_file()), None)
        self.asm_jars = tuple(
            self.repository / f'org/ow2/asm/{name}/9.8/{name}-9.8.jar'
            for name in ('asm', 'asm-tree', 'asm-commons')
        )

    def missing_files(self, *, prepare_only=False):
        required = [
            self.maven / 'bin/m2.conf',
            self.maven / 'lib/maven-core-3.9.9.jar',
            *self.asm_jars,
            self.repository / 'org/apache/maven/plugins/maven-compiler-plugin/3.14.0/maven-compiler-plugin-3.14.0.jar',
            self.repository / 'org/teavm/teavm-classlib/0.15.0/teavm-classlib-0.15.0.jar',
            self.repository / 'org/teavm/teavm-jso/0.15.0/teavm-jso-0.15.0.jar',
        ]
        if not prepare_only:
            required.append(self.repository / 'org/teavm/teavm-maven-plugin/0.15.0/teavm-maven-plugin-0.15.0.jar')
        missing = [path for path in required if not path.is_file()]
        if self.launcher is None:
            missing.append(self.maven / 'boot/plexus-classworlds-*.jar')
        return missing
