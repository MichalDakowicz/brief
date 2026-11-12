const { withAppBuildGradle, withMainActivity } = require('@expo/config-plugins');

const launchKeys = `  override fun dispatchKeyEvent(event: KeyEvent): Boolean {
    if (BriefLaunchInput.active && !event.isSystem && !event.isCtrlPressed && !event.isAltPressed && !event.isMetaPressed) {
      if (event.action == KeyEvent.ACTION_DOWN && event.repeatCount == 0) {
        reactHost?.currentReactContext?.getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
          ?.emit("brief:skip-launch", null)
      }
      return true
    }
    return super.dispatchKeyEvent(event)
  }
`;

module.exports = function withBriefBuild(config) {
  config = withMainActivity(config, mod => {
    if (!mod.modResults.contents.includes('brief:skip-launch')) {
      mod.modResults.contents = mod.modResults.contents.replace('import android.os.Bundle', 'import android.os.Bundle\nimport android.view.KeyEvent\nimport app.brief.system.BriefLaunchInput\nimport com.facebook.react.modules.core.DeviceEventManagerModule')
        .replace('class MainActivity : ReactActivity() {', `class MainActivity : ReactActivity() {\n${launchKeys}`);
    }
    return mod;
  });
  return withAppBuildGradle(config, mod => {
    const bundleMarker = '// Brief: track shared workspace inputs when bundling JavaScript.';
    if (!mod.modResults.contents.includes(bundleMarker)) mod.modResults.contents += `
${bundleMarker}
tasks.withType(com.facebook.react.tasks.BundleHermesCTask).configureEach {
  inputs.files(fileTree("\${rootProject.projectDir}/../../packages") {
    exclude "**/node_modules/**", "**/build/**", "**/dist/**"
  }).withPropertyName("briefSharedPackages")
    .withPathSensitivity(PathSensitivity.RELATIVE)
  inputs.files(
    "\${rootProject.projectDir}/../../package.json",
    "\${rootProject.projectDir}/../../package-lock.json",
    "\${rootProject.projectDir}/../package.json",
    "\${rootProject.projectDir}/../metro.config.cjs",
    "\${rootProject.projectDir}/../app.json"
  ).withPropertyName("briefBundleConfig")
    .withPathSensitivity(PathSensitivity.RELATIVE)
}
`;
    const marker = '// Brief: keep Windows CMake object paths within Ninja limits.';
    if (!mod.modResults.contents.includes(marker)) mod.modResults.contents += `\n${marker}\nandroid {\n  externalNativeBuild {\n    cmake {\n      version "3.31.6"\n      buildStagingDirectory file("\${rootProject.projectDir}/../../.cxx")\n    }\n  }\n  defaultConfig {\n    externalNativeBuild {\n      cmake { arguments "-DCMAKE_OBJECT_PATH_MAX=128" }\n    }\n  }\n}\n`;
    return mod;
  });
};
