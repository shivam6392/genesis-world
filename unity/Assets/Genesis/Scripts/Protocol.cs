using System;
using UnityEngine;

namespace Genesis {
    [Serializable] public class Vec { public float x,y,z; public Vec(){} public Vec(float x,float y,float z) { this.x=x;this.y=y;this.z=z; } public Vector3 Unity()=>new Vector3(x,y,z); }
    [Serializable] public class Citizen { public string id,name; }
    [Serializable] public class Plot { public string id,ownerId,name,houseTier,houseTierLabel; public float x,z,width,depth; public int xp,contributionCount; public bool verifiedGitHub; }
    [Serializable] public class Wallet { public int balance; public string currency; }
    [Serializable] public class Asset { public string id,name,category,color; public int cost; public Vec size; }
    [Serializable] public class Placement { public string id,propertyId,assetId; public Vec position,rotation,scale; public int floor; }
    [Serializable] public class GuestSession { public string token; public Citizen user; public Plot property; public Wallet wallet; }
    [Serializable] public class CitizenState { public Citizen user; public Plot property; public Wallet wallet; public Placement[] placements; }
    [Serializable] public class WorldSnapshot { public Plot[] plots; public Placement[] assets; public int version; }
    [Serializable] public class AssetList { public Asset[] items; }
    [Serializable] public class ConstructionResult { public Placement placement; public Wallet wallet; public int version; }
    [Serializable] public class BuildCommand {
        public int schemaVersion=1; public string requestId,action,propertyId,assetId,placementId;
        public Vec position,rotation,scale; public int floor;
        public static BuildCommand Place(Plot plot,Asset asset,Vector3 local,int floor,int rotation=0) {
            if(plot==null||asset==null)throw new ArgumentNullException("plot/asset");
            return new BuildCommand{requestId=Guid.NewGuid().ToString(),action="place_asset",propertyId=plot.id,assetId=asset.id,position=new Vec(local.x,floor*3,local.z),rotation=new Vec(0,rotation,0),scale=new Vec(1,1,1),floor=floor};
        }
        public static BuildCommand Move(Placement placement,string propertyId,Vector3 local,int floor,int rotation) => new BuildCommand{
            requestId=Guid.NewGuid().ToString(),action="move_asset",propertyId=propertyId,placementId=placement.id,position=new Vec(local.x,floor*3,local.z),rotation=new Vec(0,rotation,0),scale=placement.scale??new Vec(1,1,1),floor=floor};
        public static BuildCommand Remove(string propertyId,string placementId) => new BuildCommand { requestId=Guid.NewGuid().ToString(),action="remove_asset",propertyId=propertyId,placementId=placementId };
    }
    [Serializable] public class NaturalRequest { public string text; }
    [Serializable] public class NaturalResult { public string text; public BuildCommand[] actions; public bool requiresConfirmation; }
    [Serializable] public class ErrorResult { public string error,message; }
    public static class Geometry {
        public static Vector3 Snap(Vector3 local,float increment=1) { if(increment<=0)throw new ArgumentException("Grid increment must be positive."); return new Vector3(Mathf.Round(local.x/increment)*increment,0,Mathf.Round(local.z/increment)*increment); }
        public static bool Contains(Plot p,Vector3 local,Asset asset,int rotation=0,Vec scale=null) {
            if(p==null||asset?.size==null||float.IsNaN(local.x)||float.IsInfinity(local.x)||float.IsNaN(local.z)||float.IsInfinity(local.z))return false;
            bool swapped=Mathf.Abs(rotation%180)==90; float x=asset.size.x*(scale?.x??1),z=asset.size.z*(scale?.z??1),hx=(swapped?z:x)*.5f,hz=(swapped?x:z)*.5f;
            return local.x>=hx&&local.z>=hz&&local.x+hx<=p.width&&local.z+hz<=p.depth;
        }
        public static Vector3 World(Plot plot,Vec local,int floor)=> new Vector3(plot.x+local.x,local.y,plot.z+local.z);
    }
}
