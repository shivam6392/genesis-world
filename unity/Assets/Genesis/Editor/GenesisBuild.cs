using System;
using System.IO;
using UnityEditor;
using UnityEditor.Build.Reporting;
using UnityEngine;

namespace Genesis {
    public static class GenesisBuild {
        const string Scene="Assets/Genesis/Scenes/City.unity";
        [MenuItem("GENESIS/Configure Native Client")]
        public static void Configure(){
            PlayerSettings.companyName="Genesis World";
            PlayerSettings.productName="GENESIS";
            PlayerSettings.SetApplicationIdentifier(UnityEditor.Build.NamedBuildTarget.Android,"world.genesis.city");
            PlayerSettings.SetApplicationIdentifier(UnityEditor.Build.NamedBuildTarget.iOS,"world.genesis.city");
            PlayerSettings.defaultInterfaceOrientation=UIOrientation.AutoRotation;
            PlayerSettings.allowedAutorotateToPortrait=true;PlayerSettings.allowedAutorotateToPortraitUpsideDown=false;
            PlayerSettings.allowedAutorotateToLandscapeLeft=true;PlayerSettings.allowedAutorotateToLandscapeRight=true;
            EditorBuildSettings.scenes=new[]{new EditorBuildSettingsScene(Scene,true)};
            AssetDatabase.SaveAssets();
        }
        [MenuItem("GENESIS/Build Windows Preview")]
        public static void Windows()=>Build(BuildTarget.StandaloneWindows64,"Builds/Windows/GENESIS.exe");
        [MenuItem("GENESIS/Build Android Development APK")]
        public static void Android()=>Build(BuildTarget.Android,"Builds/Android/GENESIS-development.apk");
        [MenuItem("GENESIS/Export iOS Xcode Project")]
        public static void iOS()=>Build(BuildTarget.iOS,"Builds/iOS");
        static void Build(BuildTarget target,string location){
            Configure();
            if(!BuildPipeline.IsBuildTargetSupported(BuildPipeline.GetBuildTargetGroup(target),target)){
                Debug.LogError("Unity support module is missing for "+target+". Install the matching module through Unity Hub.");return;
            }
            Directory.CreateDirectory(Path.GetDirectoryName(location));
            if(target==BuildTarget.Android)EditorUserBuildSettings.buildAppBundle=false;
            var report=BuildPipeline.BuildPlayer(new BuildPlayerOptions{scenes=new[]{Scene},locationPathName=location,target=target,options=BuildOptions.Development});
            if(report.summary.result!=BuildResult.Succeeded)throw new Exception("GENESIS build failed: "+report.summary.result);
            Debug.Log("GENESIS build succeeded: "+report.summary.outputPath);
        }
    }
}
