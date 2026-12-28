using System;
using System.Collections.Generic;
using UnityEngine;

namespace Genesis {
    /// <summary>Original procedural placeholder meshes. Actual asset dimensions/placement are server data.</summary>
    public sealed class CityGeometry {
        readonly Transform ground,objects;
        readonly Dictionary<string,Material> materials=new Dictionary<string,Material>();
        readonly Dictionary<string,GameObject> visuals=new Dictionary<string,GameObject>();
        static readonly Color Stone=new Color(.62f,.67f,.69f), Asphalt=new Color(.13f,.17f,.19f);
        public CityGeometry(Transform root) {
            ground=new GameObject("District infrastructure").transform;ground.SetParent(root);
            objects=new GameObject("Authoritative property assets").transform;objects.SetParent(root);
            Box(ground,"Terrain",new Vector3(120,-.45f,120),new Vector3(240,.6f,240),new Color(.25f,.39f,.30f));
        }
        Material GetMaterial(Color color,float smooth=.25f) {
            string key=ColorUtility.ToHtmlStringRGBA(color)+smooth;
            if(materials.TryGetValue(key,out var m))return m;
            var shader=Shader.Find("Universal Render Pipeline/Lit")??Shader.Find("Standard")??Shader.Find("Diffuse");
            m=new Material(shader);m.color=color;
            if(m.HasProperty("_Smoothness"))m.SetFloat("_Smoothness",smooth);
            if(m.HasProperty("_Glossiness"))m.SetFloat("_Glossiness",smooth);
            materials[key]=m;return m;
        }
        GameObject Shape(Transform parent,PrimitiveType type,string name,Vector3 pos,Vector3 size,Color color,float smooth=.25f) {
            var obj=GameObject.CreatePrimitive(type);obj.name=name;obj.transform.SetParent(parent,false);obj.transform.localPosition=pos;obj.transform.localScale=size;
            obj.GetComponent<Renderer>().sharedMaterial=GetMaterial(color,smooth);var col=obj.GetComponent<Collider>(); if(col)UnityEngine.Object.Destroy(col);return obj;
        }
        GameObject Box(Transform parent,string name,Vector3 pos,Vector3 size,Color color,float smooth=.25f)=>Shape(parent,PrimitiveType.Cube,name,pos,size,color,smooth);
        void Tree(Transform p,Vector3 pos,float size=1) {
            Box(p,"Trunk",pos+Vector3.up*.68f*size,new Vector3(.20f,1.4f,.20f)*size,new Color(.29f,.22f,.14f));
            Shape(p,PrimitiveType.Sphere,"Crown",pos+Vector3.up*1.55f*size,new Vector3(1.2f,1.75f,1.2f)*size,new Color(.20f,.38f,.24f));
            Shape(p,PrimitiveType.Sphere,"Crown",pos+new Vector3(.5f,1.35f,.1f)*size,Vector3.one*.80f*size,new Color(.32f,.46f,.24f));
        }
        public void SyncPlots(Plot[] plots,string ownId) {
            for(int i=ground.childCount-1;i>=1;i--)UnityEngine.Object.Destroy(ground.GetChild(i).gameObject);
            if(plots==null)return;
            foreach(var p in plots){
                var container=new GameObject("Plot "+p.id);container.transform.SetParent(ground,false);container.transform.localPosition=new Vector3(p.x,0,p.z);
                bool own=p.id==ownId;
                Box(container.transform,"Plot",new Vector3(p.width/2,-.09f,p.depth/2),new Vector3(p.width,.18f,p.depth),own?new Color(.35f,.50f,.36f):new Color(.29f,.43f,.33f));
                Box(container.transform,"Sidewalk",new Vector3(p.width/2,-.015f,-.65f),new Vector3(p.width+2,.12f,1.3f),Stone);
                Box(container.transform,"Street",new Vector3(p.width/2,-.12f,-2.1f),new Vector3(p.width+2,.08f,1.65f),Asphalt);
                for(float x=2;x<p.width;x+=4)Box(container.transform,"Lane divider",new Vector3(x,-.07f,-2.1f),new Vector3(1.2f,.015f,.06f),Color.white);
                Tree(container.transform,new Vector3(-.65f,0,1),.8f);
                Tree(container.transform,new Vector3(p.width+.65f,0,p.depth-1),.8f);
                if(own){
                    var stripe=new Color(.59f,.94f,.74f);
                    Box(container.transform,"Property edge",new Vector3(.05f,.05f,p.depth/2),new Vector3(.1f,.05f,p.depth),stripe);
                    Box(container.transform,"Property edge",new Vector3(p.width-.05f,.05f,p.depth/2),new Vector3(.1f,.05f,p.depth),stripe);
                    Box(container.transform,"Property edge",new Vector3(p.width/2,.05f,.05f),new Vector3(p.width,.05f,.1f),stripe);
                    Box(container.transform,"Property edge",new Vector3(p.width/2,.05f,p.depth-.05f),new Vector3(p.width,.05f,.1f),stripe);
                    // Meter-grid markers at the owned plot, solely decorative.
                    for(int n=1;n<p.width;n++)Box(container.transform,"Grid",new Vector3(n,.005f,p.depth/2),new Vector3(.02f,.01f,p.depth),new Color(.39f,.55f,.41f));
                    for(int n=1;n<p.depth;n++)Box(container.transform,"Grid",new Vector3(p.width/2,.005f,n),new Vector3(p.width,.01f,.02f),new Color(.39f,.55f,.41f));
                }
            }
        }
        public void SyncAssets(WorldSnapshot snapshot,Dictionary<string,Asset> library) {
            if(snapshot?.assets==null||snapshot.plots==null)return;
            var plots=new Dictionary<string,Plot>();foreach(var p in snapshot.plots)plots[p.id]=p;
            var touched=new HashSet<string>();
            foreach(var placement in snapshot.assets){
                if(string.IsNullOrWhiteSpace(placement.id)||placement.position==null||!plots.TryGetValue(placement.propertyId,out var plot)||!library.TryGetValue(placement.assetId,out var a))continue;
                touched.Add(placement.id);
                if(!visuals.TryGetValue(placement.id,out var g)){
                    g=CreateAsset(a,objects,placement.id);visuals[placement.id]=g;
                }
                g.transform.localPosition=Geometry.World(plot,placement.position,placement.floor);
                g.transform.localRotation=Quaternion.Euler(placement.rotation?.Unity()??Vector3.zero);
                g.transform.localScale=placement.scale?.Unity()??Vector3.one;
            }
            var removed=new List<string>();foreach(var pair in visuals)if(!touched.Contains(pair.Key)){UnityEngine.Object.Destroy(pair.Value);removed.Add(pair.Key);}
            foreach(var key in removed)visuals.Remove(key);
        }
        GameObject CreateAsset(Asset asset,Transform parent,string id) {
            Vector3 s=asset.size?.Unity()??Vector3.one; s=Vector3.Max(s,Vector3.one*.12f);
            var g=new GameObject(asset.name+" • "+id);g.transform.SetParent(parent,false);
            var p=g.transform;Color.TryParseHtmlString(asset.color,out Color accent);if(accent.a==0)accent=new Color(.77f,.68f,.55f);
            string key=(asset.id+" "+asset.category+" "+asset.name).ToLowerInvariant();
            var glass=new Color(.25f,.43f,.50f), dark=new Color(.13f,.16f,.18f), wood=new Color(.49f,.35f,.24f);
            if(key.Contains("house")||key.Contains("villa")||key.Contains("building")||key.Contains("home")){
                Box(p,"White limestone plinth",new Vector3(0,s.y*.06f,0),new Vector3(s.x,s.y*.12f,s.z),Stone);
                Box(p,"Exterior shell",new Vector3(0,s.y*.5f,0),new Vector3(s.x*.96f,s.y*.76f,s.z*.95f),accent);
                Box(p,"Floating roof",new Vector3(0,s.y*.92f,0),new Vector3(s.x,s.y*.14f,s.z),dark);
                Box(p,"Panoramic glazing",new Vector3(-s.x*.12f,s.y*.48f,-s.z*.481f),new Vector3(s.x*.68f,s.y*.52f,.06f),glass,.85f);
                Box(p,"Entry door",new Vector3(s.x*.34f,s.y*.41f,-s.z*.483f),new Vector3(s.x*.17f,s.y*.64f,.07f),wood);
                for(int i=1;i<=3;i++)Box(p,"Window mullion",new Vector3(-s.x*.45f+i*s.x*.17f,s.y*.48f,-s.z*.489f),new Vector3(.06f,s.y*.52f,.08f),dark);
                Box(p,"Roof garden",new Vector3(s.x*.10f,s.y*.995f,s.z*.1f),new Vector3(s.x*.4f,.06f,s.z*.4f),new Color(.31f,.46f,.25f));
            } else if(key.Contains("pool")){
                Box(p,"Travertine pool",new Vector3(0,s.y*.5f,0),s,Stone);
                Box(p,"Water",new Vector3(0,s.y*.97f,0),new Vector3(s.x*.84f,.025f,s.z*.83f),new Color(.12f,.65f,.76f),.92f);
            } else if(key.Contains("tree")||key.Contains("plant")||key.Contains("garden")) {
                if(key.Contains("garden"))Box(p,"Garden bed",new Vector3(0,.08f,0),new Vector3(s.x,.16f,s.z),new Color(.31f,.49f,.27f));
                Tree(p,Vector3.zero,Mathf.Min(1,s.y/2.4f));
            } else if(key.Contains("sofa")||key.Contains("couch")||key.Contains("bed")) {
                Box(p,"Platform",new Vector3(0,s.y*.3f,0),new Vector3(s.x*.97f,s.y*.32f,s.z*.95f),wood);
                Box(p,"Cushion",new Vector3(0,s.y*.56f,-s.z*.1f),new Vector3(s.x*.9f,s.y*.26f,s.z*.72f),accent);
                Box(p,"Backrest",new Vector3(0,s.y*.72f,s.z*.36f),new Vector3(s.x*.93f,s.y*.48f,s.z*.24f),accent);
            } else if(key.Contains("car")||key.Contains("vehicle")) {
                Box(p,"Body",new Vector3(0,s.y*.36f,0),new Vector3(s.x*.93f,s.y*.48f,s.z*.96f),accent,.7f);
                Box(p,"Cabin",new Vector3(0,s.y*.72f,s.z*.1f),new Vector3(s.x*.78f,s.y*.4f,s.z*.51f),glass,.85f);
                foreach(float x in new[]{-.43f,.43f})foreach(float z in new[]{-.34f,.34f})Shape(p,PrimitiveType.Sphere,"Wheel",new Vector3(s.x*x,s.y*.22f,s.z*z),new Vector3(s.x*.18f,s.y*.43f,s.y*.43f),dark);
            } else if(key.Contains("window")||key.Contains("door")||key.Contains("wall")) {
                Box(p,"Structural component",new Vector3(0,s.y*.5f,0),s,key.Contains("window")?glass:accent,.4f);
            } else {
                Box(p,"Asset preview",new Vector3(0,s.y*.5f,0),s,accent,.4f);
            }
            return g;
        }
        public void Dispose(){foreach(var m in materials.Values)UnityEngine.Object.Destroy(m);materials.Clear();}
    }
}
