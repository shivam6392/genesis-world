using NUnit.Framework;
using UnityEngine;

namespace Genesis.Tests {
    public class ProtocolTests {
        readonly Plot plot=new Plot {id="plot-1",x=20,z=40,width=20,depth=20};
        readonly Asset asset=new Asset {id="sofa",size=new Vec(4,1,2),cost=10};
        [Test] public void RoundTripWireCommand(){
            var command=BuildCommand.Place(plot,asset,new Vector3(4,0,7),2,90);
            var roundTrip=JsonUtility.FromJson<BuildCommand>(JsonUtility.ToJson(command));
            Assert.AreEqual("place_asset",roundTrip.action);
            Assert.AreEqual("plot-1",roundTrip.propertyId);
            Assert.AreEqual("sofa",roundTrip.assetId);
            Assert.AreEqual(6,roundTrip.position.y);
            Assert.AreEqual(90,roundTrip.rotation.y);
            Assert.AreEqual(1,roundTrip.schemaVersion);
            Assert.AreEqual(2,roundTrip.floor);
            Assert.IsNotEmpty(roundTrip.requestId);
        }
        [Test] public void LocalCoordinatesUseCenterAndRotation(){
            Assert.IsFalse(Geometry.Contains(plot,new Vector3(1,0,4),asset));
            Assert.IsTrue(Geometry.Contains(plot,new Vector3(1,0,4),asset,90));
            Assert.IsFalse(Geometry.Contains(plot,new Vector3(19,0,19),asset,90));
            Assert.IsTrue(Geometry.Contains(plot,new Vector3(10,0,10),asset,90));
        }
        [Test] public void WorldCoordinatesDoNotDoubleCountFloor(){
            Assert.AreEqual(new Vector3(23,6,49),Geometry.World(plot,new Vec(3,6,9),2));
        }
        [Test] public void MoveRetainsPurchasedScale(){
            var placement=new Placement{id="placed-1",scale=new Vec(1.5f,1.25f,1),position=new Vec(5,0,5)};
            var moved=BuildCommand.Move(placement,plot.id,new Vector3(7,0,7),3,180);
            Assert.AreEqual("move_asset",moved.action);
            Assert.AreEqual("placed-1",moved.placementId);
            Assert.AreEqual(9,moved.position.y);
            Assert.AreEqual(1.5f,moved.scale.x);
        }
        [Test] public void RequestIdsUniqueAndTokenAbsentFromBody(){
            var first=BuildCommand.Place(plot,asset,new Vector3(4,0,7),0);
            var second=BuildCommand.Place(plot,asset,new Vector3(4,0,7),0);
            Assert.AreNotEqual(first.requestId,second.requestId);
            Assert.IsFalse(JsonUtility.ToJson(first).Contains("token"));
            Assert.AreEqual("remove_asset",BuildCommand.Remove(plot.id,"p").action);
        }
    }
}
