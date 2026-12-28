using UnityEngine;

namespace Genesis {
    public sealed class OrbitControls:MonoBehaviour {
        public Vector3 Target=new Vector3(10,0,10); public bool PointerBlocked;
        float yaw=35,pitch=50,distance=42; Vector2 last; bool dragging;
        public void Center(Vector3 target){Target=target;}
        void LateUpdate() {
            if(!PointerBlocked) {
                if(Input.touchCount>=2){
                    var a=Input.GetTouch(0);var b=Input.GetTouch(1);
                    var before=(a.position-a.deltaPosition)-(b.position-b.deltaPosition);
                    var now=a.position-b.position;distance=Mathf.Clamp(distance+(before.magnitude-now.magnitude)*.045f,8,125);dragging=false;
                }else if(Input.touchCount==1) {
                    var t=Input.GetTouch(0);
                    if(t.phase==TouchPhase.Moved){yaw+=t.deltaPosition.x*.12f;pitch=Mathf.Clamp(pitch-t.deltaPosition.y*.12f,20,80);}
                }else {
                    if(Input.GetMouseButtonDown(1)){last=Input.mousePosition;dragging=true;}
                    if(Input.GetMouseButtonUp(1))dragging=false;
                    if(dragging){var p=(Vector2)Input.mousePosition;var d=p-last;last=p;yaw+=d.x*.18f;pitch=Mathf.Clamp(pitch-d.y*.18f,20,80);}
                    distance=Mathf.Clamp(distance-Input.mouseScrollDelta.y*2.5f,8,125);
                    var move=new Vector3((Input.GetKey(KeyCode.D)||Input.GetKey(KeyCode.RightArrow)?1:0)-(Input.GetKey(KeyCode.A)||Input.GetKey(KeyCode.LeftArrow)?1:0),0,(Input.GetKey(KeyCode.W)||Input.GetKey(KeyCode.UpArrow)?1:0)-(Input.GetKey(KeyCode.S)||Input.GetKey(KeyCode.DownArrow)?1:0));
                    Target+=Quaternion.Euler(0,yaw,0)*move*Time.deltaTime*12;
                }
            }else dragging=false;
            var rotation=Quaternion.Euler(pitch,yaw,0);transform.position=Target+rotation*Vector3.back*distance;transform.rotation=rotation;
        }
    }
}
