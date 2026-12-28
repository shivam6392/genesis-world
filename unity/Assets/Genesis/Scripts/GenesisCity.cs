using System;
using System.Collections;
using System.Collections.Generic;
using UnityEngine;

namespace Genesis {
    public sealed class GenesisCity:MonoBehaviour {
        public const string DefaultOrigin="https://genesis-world-q10g.onrender.com";
        CityApi api; CityGeometry geometry; OrbitControls orbit; Camera sceneCamera;
        WorldSnapshot world; GuestSession session; CitizenState citizen;
        Dictionary<string,Asset> byId=new Dictionary<string,Asset>(); Asset[] catalog=Array.Empty<Asset>();
        int version=-1,plotCount=-1; string ownPlot,plotTiers; Coroutine events; LineRenderer previewLine; Material previewMaterial; bool busy,meBusy; float lastRefresh;
        string status="Connecting to the shared world…",origin=DefaultOrigin,naturalText="";
        NaturalResult preview; BuildCommand pendingCommand; string pendingKey; Asset selected; int floor,rotation;
        Vector3? targetLocal; string selectedPlacementId; Placement moving; bool inputEndpoint,showCatalog=true,showNatural;
        Vector2 scroll,touchStart;
        Texture2D panelTexture,buttonTexture,selectedTexture;
        Rect panelRect;
        GUIStyle title,body,button,secondary,chosen,field,plotLabel;
        [RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.AfterSceneLoad)]
        static void Bootstrap(){if(FindFirstObjectByType<GenesisCity>()==null)new GameObject("GENESIS City Client").AddComponent<GenesisCity>();}
        void Start(){
            if(SystemInfo.graphicsDeviceType!=UnityEngine.Rendering.GraphicsDeviceType.Null)Application.targetFrameRate=45;
            var cameraObject=new GameObject("Genesis orbit camera");
            sceneCamera=cameraObject.AddComponent<Camera>();sceneCamera.fieldOfView=43;sceneCamera.nearClipPlane=.15f;sceneCamera.farClipPlane=450;sceneCamera.backgroundColor=new Color(.16f,.25f,.36f);sceneCamera.clearFlags=CameraClearFlags.SolidColor;
            orbit=cameraObject.AddComponent<OrbitControls>();orbit.Center(new Vector3(10,0,10));cameraObject.AddComponent<AudioListener>();
            foreach(var other in FindObjectsByType<Camera>(FindObjectsSortMode.None))if(other!=sceneCamera){other.enabled=false;var l=other.GetComponent<AudioListener>();if(l)l.enabled=false;}
            var light=new GameObject("Afternoon sun");var sun=light.AddComponent<Light>();sun.type=LightType.Directional;sun.intensity=1.8f;sun.color=new Color(1,.94f,.83f);sun.shadows=LightShadows.Soft;light.transform.rotation=Quaternion.Euler(49,-38,0);
            RenderSettings.ambientLight=new Color(.61f,.65f,.70f);RenderSettings.fog=true;RenderSettings.fogColor=sceneCamera.backgroundColor;RenderSettings.fogMode=FogMode.Linear;RenderSettings.fogStartDistance=80;RenderSettings.fogEndDistance=230;
            geometry=new CityGeometry(transform);
            var guide=new GameObject("Construction preview");guide.transform.SetParent(transform,false);previewLine=guide.AddComponent<LineRenderer>();previewLine.useWorldSpace=true;previewLine.positionCount=5;previewLine.startWidth=.07f;previewLine.endWidth=.07f;
            var lineShader=Shader.Find("Sprites/Default")??Shader.Find("Unlit/Color");if(lineShader)previewLine.material=previewMaterial=new Material(lineShader);
            previewLine.enabled=false;Connect();
        }
        void Connect(){
            if(events!=null)StopCoroutine(events);api?.StopEvents();
            try{api=new CityApi(origin);}catch(ArgumentException e){status=e.Message;return;}
            session=null;citizen=null;pendingCommand=null;pendingKey=null;world=null;version=-1;plotCount=-1;ownPlot=null;plotTiers=null;selected=null;moving=null;targetLocal=null;byId.Clear();catalog=Array.Empty<Asset>();
            StartCoroutine(ConnectRoutine());
        }
        IEnumerator ConnectRoutine(){
            busy=true;status="Loading city catalog…";
            yield return api.Catalog(c=>{catalog=c;foreach(var a in c)byId[a.id]=a;},Error);
            busy=false;Refresh();events=StartCoroutine(ListenEvents());
        }
        IEnumerator ListenEvents(){var active=api;while(active==api){yield return active.Events(SyncWorld);yield return new WaitForSecondsRealtime(3);}}
        void SyncWorld(WorldSnapshot snapshot){
            if(snapshot==null||snapshot.plots==null||snapshot.assets==null||snapshot.version<version)return;
            world=snapshot;string own=session?.property?.id;
            string tiers=string.Join("|",Array.ConvertAll(snapshot.plots,p=>p.id+":"+p.houseTier));
            if(plotCount!=snapshot.plots.Length||ownPlot!=own||plotTiers!=tiers){geometry.SyncPlots(snapshot.plots,own);plotCount=snapshot.plots.Length;ownPlot=own;plotTiers=tiers;}
            if(version!=snapshot.version){version=snapshot.version;geometry.SyncAssets(snapshot,byId);}
            if(status.StartsWith("Connecting")||status.StartsWith("Loading"))status="World synchronized.";
        }
        void Error(string e){status=e;if(api!=null&&!api.SignedIn){session=null;citizen=null;}}
        void Refresh(){if(api==null||busy)return;lastRefresh=Time.unscaledTime;StartCoroutine(RefreshRoutine());}
        IEnumerator RefreshRoutine(){
            busy=true;
            yield return api.World(SyncWorld,Error);
            busy=false;
            if(api.SignedIn&&!meBusy){meBusy=true;yield return api.Me(s=>{citizen=s;},Error);meBusy=false;}
        }
        void BeginGuest(){if(busy||api==null||api.SignedIn)return;StartCoroutine(GuestRoutine());}
        IEnumerator GuestRoutine(){
            busy=true;status="Allocating your plot…";
            yield return api.Guest(s=>{
                session=s;citizen=new CitizenState{user=s.user,property=s.property,wallet=s.wallet};
                orbit.Center(new Vector3(s.property.x+s.property.width/2,0,s.property.z+s.property.depth/2));
                version=-1;status="Your land is ready. Select a catalog asset to begin.";
            },Error);busy=false;Refresh();
        }
        void Update(){
            geometry?.Animate(Time.unscaledTime);
            if(api!=null&&!busy&&Time.unscaledTime-lastRefresh>4.0f)Refresh();
            if(previewLine!=null){
                previewLine.enabled=targetLocal.HasValue&&selected!=null&&session?.property!=null;
                if(previewLine.enabled){
                    Vector3 center=new Vector3(session.property.x+targetLocal.Value.x,floor*3+.07f,session.property.z+targetLocal.Value.z);
                    var half=Vector3.Scale(selected.size?.Unity()??Vector3.one,moving?.scale?.Unity()??Vector3.one)*.5f;var rot=Quaternion.Euler(0,rotation,0);
                    Vector3[] corners={new Vector3(-half.x,0,-half.z),new Vector3(half.x,0,-half.z),new Vector3(half.x,0,half.z),new Vector3(-half.x,0,half.z),new Vector3(-half.x,0,-half.z)};
                    for(int n=0;n<corners.Length;n++)previewLine.SetPosition(n,center+rot*corners[n]);
                    var color=Geometry.Contains(session.property,targetLocal.Value,selected,rotation,moving?.scale)?new Color(.3f,1,.75f):new Color(1,.35f,.25f);
                    previewLine.startColor=color;previewLine.endColor=color;
                }
            }
            if(orbit==null)return;
            Vector2 pointer=Input.touchCount>0?Input.GetTouch(0).position:(Vector2)Input.mousePosition;
            float scale=Mathf.Max(.75f,Mathf.Min(1.4f,Screen.width/850f));
            var logical=new Vector2(pointer.x/scale,(Screen.height-pointer.y)/scale);
            orbit.PointerBlocked=panelRect.Contains(logical);
            if(orbit.PointerBlocked||session==null)return;
            if(Input.touchCount==1){
                Touch t=Input.GetTouch(0);
                if(t.phase==TouchPhase.Began)touchStart=t.position;
                if(t.phase==TouchPhase.Ended&&Vector2.Distance(touchStart,t.position)<16)ChoosePoint(t.position);
            }else if(Input.touchCount==0&&Input.GetMouseButtonDown(0))ChoosePoint(Input.mousePosition);
        }
        void ChoosePoint(Vector2 screen){
            if(sceneCamera==null||session?.property==null)return;
            var ray=sceneCamera.ScreenPointToRay(screen);
            if(!new Plane(Vector3.up,new Vector3(0,floor*3,0)).Raycast(ray,out var d))return;
            Vector3 point=ray.GetPoint(d),local=Geometry.Snap(point-new Vector3(session.property.x,floor*3,session.property.z));
            targetLocal=local;if(moving==null)selectedPlacementId=null;
            if(selected==null&&citizen?.placements!=null){
                float best=1.8f;
                foreach(var p in citizen.placements){if(p.floor!=floor||p.position==null)continue;float dist=Vector2.Distance(new Vector2(p.position.x,p.position.z),new Vector2(local.x,local.z));if(dist<best){best=dist;selectedPlacementId=p.id;}}
            }
            status=selected!=null?("Preview "+selected.name+" at "+local.x+", "+local.z+"."):selectedPlacementId!=null?"Asset selected for removal.":"Choose a catalog asset.";
        }
        void Place(){
            if(selected==null||session==null||targetLocal==null||busy)return;
            if(!Geometry.Contains(session.property,targetLocal.Value,selected,rotation,moving?.scale)){status="Preview extends outside your plot. Choose another position.";return;}
            var command=moving==null?BuildCommand.Place(session.property,selected,targetLocal.Value,floor,rotation):BuildCommand.Move(moving,session.property.id,targetLocal.Value,floor,rotation);
            StartCoroutine(Submit(command));
        }
        IEnumerator Submit(BuildCommand command){
            // Preserve the exact request ID if a response is lost and the user
            // chooses to repeat the same command. The durable server ledger deduplicates it.
            string requestId=command.requestId;command.requestId="";string key=JsonUtility.ToJson(command);command.requestId=requestId;
            if(pendingCommand!=null&&pendingKey==key)command=pendingCommand;
            else{pendingCommand=command;pendingKey=key;}
            busy=true;status="Validating construction on the server…";
            yield return api.Construct(command,result=>{
                pendingCommand=null;pendingKey=null;
                if(result?.wallet!=null){if(citizen!=null)citizen.wallet=result.wallet;session.wallet=result.wallet;}
                status="Construction saved. World synchronization in progress.";targetLocal=null;selectedPlacementId=null;moving=null;version=-1;
            },e=>{Error(e);status+=" Repeat the unchanged command to reuse its request ID.";});
            busy=false;Refresh();
        }
        IEnumerator Interpret(){
            status="Preparing structured preview…";busy=true;
            yield return api.Interpret(naturalText,result=>{preview=result;status=preview?.actions?.Length>0?"Preview ready. Review before applying.":"No supported construction command found.";},Error);busy=false;
        }
        IEnumerator ApplyPreview(){
            var actions=preview?.actions;preview=null;
            if(actions==null||session==null)yield break;
            busy=true;
            foreach(var action in actions){
                action.schemaVersion=1;action.requestId=Guid.NewGuid().ToString();action.propertyId=session.property.id;
                bool success=false;
                yield return api.Construct(action,_=>success=true,Error);
                if(!success){status="Stopped at the first rejected command. Refreshing saved results.";break;}
            }
            busy=false;version=-1;Refresh();
        }
        Texture2D Flat(Color c){var t=new Texture2D(1,1);t.SetPixel(0,0,c);t.Apply();return t;}
        void InitStyles(){
            if(title!=null)return;panelTexture=Flat(new Color(.055f,.085f,.11f,.94f));buttonTexture=Flat(new Color(.24f,.34f,.40f));selectedTexture=Flat(new Color(.17f,.53f,.46f));
            title=new GUIStyle(GUI.skin.label){fontSize=22,fontStyle=FontStyle.Bold,wordWrap=true}; title.normal.textColor=new Color(.95f,.99f,.97f);
            body=new GUIStyle(GUI.skin.label){fontSize=12,wordWrap=true};body.normal.textColor=new Color(.88f,.94f,.94f);
            button=new GUIStyle(GUI.skin.button){fontSize=13,fontStyle=FontStyle.Bold,wordWrap=true,alignment=TextAnchor.MiddleCenter};button.normal.background=selectedTexture;button.normal.textColor=Color.white;
            secondary=new GUIStyle(button);secondary.normal.background=buttonTexture;
            chosen=new GUIStyle(secondary);chosen.normal.background=selectedTexture;
            field=new GUIStyle(GUI.skin.textField){fontSize=13,wordWrap=true};
            plotLabel=new GUIStyle(body){fontSize=11,alignment=TextAnchor.MiddleCenter,wordWrap=false};
            plotLabel.normal.textColor=new Color(.93f,.98f,.95f);
        }
        void OnGUI(){
            InitStyles();float scale=Mathf.Max(.75f,Mathf.Min(1.4f,Screen.width/850f));
            var safe=Screen.safeArea;GUI.matrix=Matrix4x4.TRS(Vector3.zero,Quaternion.identity,new Vector3(scale,scale,1));
            float panelWidth=Mathf.Min(315,(safe.width/scale)*.75f),panelHeight=Mathf.Min(760,safe.height/scale-20);
            panelRect=new Rect(safe.x/scale+10,(Screen.height-safe.yMax)/scale+10,panelWidth,panelHeight);
            if(world?.plots!=null&&sceneCamera!=null){
                int drawn=0;
                foreach(var plot in world.plots){
                    if(string.IsNullOrWhiteSpace(plot.name)||drawn>=18)continue;
                    Vector3 center=new Vector3(plot.x+plot.width/2,1.0f,plot.z+plot.depth/2),screen=sceneCamera.WorldToScreenPoint(center);
                    if(screen.z<0||Vector3.Distance(sceneCamera.transform.position,center)>65)continue;
                    string label=plot.name+(string.IsNullOrWhiteSpace(plot.houseTierLabel)?"":" · "+plot.houseTierLabel)+(plot.verifiedGitHub?" ✓":"");
                    Vector2 size=plotLabel.CalcSize(new GUIContent(label));var rect=new Rect(screen.x/scale-size.x/2-7,(Screen.height-screen.y)/scale-size.y/2,size.x+14,size.y+5);
                    if(panelRect.Overlaps(rect)||rect.x<0||rect.xMax>Screen.width/scale||rect.y<0||rect.yMax>Screen.height/scale)continue;
                    GUI.DrawTexture(rect,panelTexture);GUI.Label(rect,label,plotLabel);drawn++;
                }
            }
            GUI.DrawTexture(panelRect,panelTexture);
            GUILayout.BeginArea(new Rect(panelRect.x+14,panelRect.y+12,panelRect.width-28,panelRect.height-24));
            GUILayout.Label("GENESIS",title);
            GUILayout.Label("CITY  /  SHARED WORLD",body);
            GUILayout.Label(world==null?"Loading world…":$"{world.plots?.Length??0} plots • revision {world.version}",body);
            GUILayout.Space(5);GUILayout.Label(status,body);
            if(session==null) {
                GUI.enabled=!busy; if(GUILayout.Button("CREATE GUEST PLOT",button,GUILayout.Height(44)))BeginGuest();GUI.enabled=true;
                GUILayout.Label("Guest access expires after 8 hours; this native preview keeps the token in memory only. Closing the app ends access to that session.",body);
            }else{
                GUILayout.Label(session.user?.name??"Guest",title);
                GUILayout.Label($"{citizen?.wallet?.balance??session.wallet?.balance??0} {session.wallet?.currency??"GENESIS"}",body);
                if(GUILayout.Button("MY PROPERTY",secondary,GUILayout.Height(33)))orbit.Center(new Vector3(session.property.x+session.property.width/2,0,session.property.z+session.property.depth/2));
                GUILayout.BeginHorizontal();
                if(GUILayout.Button(showCatalog?"Hide assets":"Show assets",secondary,GUILayout.Height(29)))showCatalog=!showCatalog;
                if(GUILayout.Button(showNatural?"Hide builder":"Text builder",secondary,GUILayout.Height(29)))showNatural=!showNatural;
                GUILayout.EndHorizontal();
                scroll=GUILayout.BeginScrollView(scroll);
                if(showCatalog){
                    GUILayout.Label("ASSET COLLECTION",body);
                    foreach(var a in catalog){if(GUILayout.Button($"{a.name}   •   {a.cost}",selected==a?chosen:secondary,GUILayout.Height(34))){selected=a;moving=null;targetLocal=null;selectedPlacementId=null;}}
                }
                if(showNatural){
                    GUILayout.Space(10);GUILayout.Label("Describe a supported construction request",body);naturalText=GUILayout.TextField(naturalText,field,GUILayout.Height(42));
                    GUI.enabled=!busy&&!string.IsNullOrWhiteSpace(naturalText);
                    if(GUILayout.Button("PREVIEW REQUEST",button,GUILayout.Height(33)))StartCoroutine(Interpret());
                    GUI.enabled=true;
                    if(preview?.actions!=null){foreach(var a in preview.actions)GUILayout.Label($"{a.action}: {a.assetId} at {a.position?.x}, {a.position?.z} / floor {a.floor}",body);
                        GUI.enabled=!busy&&preview.actions.Length>0;if(GUILayout.Button("CONFIRM ALL (server validates)",button,GUILayout.Height(36)))StartCoroutine(ApplyPreview());GUI.enabled=true;}
                }
                GUILayout.EndScrollView();
                GUILayout.Space(4);
                GUILayout.BeginHorizontal();if(GUILayout.Button("Floor –",secondary,GUILayout.Height(33))){floor=Mathf.Max(0,floor-1);targetLocal=null;}GUILayout.Label($"F{floor}",body,GUILayout.Width(34));if(GUILayout.Button("Floor +",secondary,GUILayout.Height(33))){floor=Mathf.Min(3,floor+1);targetLocal=null;}GUILayout.EndHorizontal();
                GUILayout.BeginHorizontal();if(GUILayout.Button("Rotate "+rotation+"°",secondary,GUILayout.Height(36)))rotation=(rotation+90)%360;
                if(GUILayout.Button("Deselect",secondary,GUILayout.Height(36))){selected=null;moving=null;selectedPlacementId=null;targetLocal=null;}
                GUILayout.EndHorizontal();
                GUI.enabled=!busy&&selected!=null&&targetLocal.HasValue;if(GUILayout.Button(moving==null?"CONFIRM PLACEMENT":"CONFIRM MOVE",button,GUILayout.Height(42)))Place();GUI.enabled=true;
                if(selected==null&&selectedPlacementId!=null){
                    GUI.enabled=!busy;GUILayout.BeginHorizontal();
                    if(GUILayout.Button("Move selected",secondary,GUILayout.Height(33))){
                        moving=Array.Find(citizen?.placements??Array.Empty<Placement>(),p=>p.id==selectedPlacementId);
                        if(moving!=null&&byId.TryGetValue(moving.assetId,out selected)){rotation=(int)(moving.rotation?.y??0);targetLocal=null;status="Choose destination for move.";}
                    }
                    if(GUILayout.Button("Remove",secondary,GUILayout.Height(33)))StartCoroutine(Submit(BuildCommand.Remove(session.property.id,selectedPlacementId)));
                    GUILayout.EndHorizontal();GUI.enabled=true;
                }
                GUILayout.Label("Tap land to choose a location. Rotate by right drag or one-finger swipe; zoom by scroll or pinch.",body);
            }
            if(GUILayout.Button(inputEndpoint?"Hide server":"Server settings",secondary,GUILayout.Height(29)))inputEndpoint=!inputEndpoint;
            if(inputEndpoint){origin=GUILayout.TextField(origin,field,GUILayout.Height(30));GUI.enabled=!busy&&session==null;if(GUILayout.Button("Connect",secondary,GUILayout.Height(28)))Connect();GUI.enabled=true;}
            GUILayout.EndArea();
        }
        void OnDrawGizmos(){if(targetLocal.HasValue&&session?.property!=null){Gizmos.color=Color.cyan;Gizmos.DrawWireSphere(Geometry.World(session.property,new Vec(targetLocal.Value.x,floor*3,targetLocal.Value.z),floor)+Vector3.up*.2f,.5f);}}
        void OnDestroy(){api?.StopEvents();api?.ClearSession();if(previewMaterial)Destroy(previewMaterial);geometry?.Dispose();if(panelTexture)Destroy(panelTexture);if(buttonTexture)Destroy(buttonTexture);if(selectedTexture)Destroy(selectedTexture);}
    }
}
