const { withAppBuildGradle } = require('@expo/config-plugins');

module.exports = function withBriefBuild(config) {
  return withAppBuildGradle(config, mod => {
    const marker = '// Brief: keep Windows CMake object paths within Ninja limits.';
    if (!mod.modResults.contents.includes(marker)) mod.modResults.contents += `\n${marker}\nandroid {\n  externalNativeBuild {\n    cmake {\n      version "3.31.6"\n      buildStagingDirectory file("\${rootProject.projectDir}/../../.cxx")\n    }\n  }\n  defaultConfig {\n    externalNativeBuild {\n      cmake { arguments "-DCMAKE_OBJECT_PATH_MAX=128" }\n    }\n  }\n}\n`;
    return mod;
  });
};
