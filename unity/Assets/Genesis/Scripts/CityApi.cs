using System;
using System.Collections;
using System.Text;
using UnityEngine;
using UnityEngine.Networking;

namespace Genesis {
    public sealed class CityApi {
        readonly string origin; string bearer; UnityWebRequest eventRequest;
        public bool SignedIn => !string.IsNullOrEmpty(bearer);
        public CityApi(string origin) {
            if(!Uri.TryCreate(origin,UriKind.Absolute,out var uri)||!string.IsNullOrEmpty(uri.UserInfo)||!string.IsNullOrEmpty(uri.Query)||!string.IsNullOrEmpty(uri.Fragment)||uri.AbsolutePath!="/" || (uri.Scheme!="https" && !(uri.Scheme=="http" && uri.IsLoopback)))throw new ArgumentException("Use an HTTPS origin, or loopback HTTP for local development.");
            this.origin=uri.GetLeftPart(UriPartial.Authority);
        }
        public void ClearSession()=>bearer=null;
        IEnumerator Request(string method,string resource,string body,bool auth,Action<string> ok,Action<string> fail) {
            if(auth&&!SignedIn){fail("Create a guest session first.");yield break;}
            using(var request=new UnityWebRequest(origin+"/api/city/"+resource,method)) {
                request.timeout=20;request.redirectLimit=0;request.downloadHandler=new DownloadHandlerBuffer();
                request.SetRequestHeader("Accept","application/json");
                if(body!=null){request.uploadHandler=new UploadHandlerRaw(Encoding.UTF8.GetBytes(body));request.SetRequestHeader("Content-Type","application/json");}
                if(auth)request.SetRequestHeader("Authorization","Bearer "+bearer);
                yield return request.SendWebRequest();
                if(request.result!=UnityWebRequest.Result.Success){
                    if(request.responseCode==401)ClearSession();
                    string detail=null;try { var e=JsonUtility.FromJson<ErrorResult>(request.downloadHandler.text);detail=e?.error??e?.message; }catch(ArgumentException){}
                    fail(string.IsNullOrWhiteSpace(detail)?"Request failed ("+request.responseCode+"). Check connection.":detail); yield break;
                }
                ok(request.downloadHandler.text);
            }
        }
        sealed class EventBuffer : DownloadHandlerScript {
            readonly Decoder decoder=Encoding.UTF8.GetDecoder(); readonly StringBuilder pending=new StringBuilder();
            readonly Action<WorldSnapshot> receive;
            public EventBuffer(Action<WorldSnapshot> receive):base(new byte[32768]){this.receive=receive;}
            protected override bool ReceiveData(byte[] data,int length){
                if(length<=0)return true;
                var chars=new char[Encoding.UTF8.GetMaxCharCount(length)];
                int n=decoder.GetChars(data,0,length,chars,0,false);pending.Append(chars,0,n);
                if(pending.Length>2_000_000)return false;
                int newline;
                while((newline=IndexOfNewline())>=0){
                    string line=pending.ToString(0,newline).TrimEnd('\r');pending.Remove(0,newline+1);
                    if(line.StartsWith("data: ",StringComparison.Ordinal)){try{var w=JsonUtility.FromJson<WorldSnapshot>(line.Substring(6));if(w?.plots!=null&&w.assets!=null)receive(w);}catch(ArgumentException){}}
                }
                return true;
            }
            int IndexOfNewline(){for(int i=0;i<pending.Length;i++)if(pending[i]=='\n')return i;return -1;}
        }
        public IEnumerator Events(Action<WorldSnapshot> receive){
            using(var request=new UnityWebRequest(origin+"/api/city/events","GET")){
                eventRequest=request;request.redirectLimit=0;request.downloadHandler=new EventBuffer(receive);
                request.SetRequestHeader("Accept","text/event-stream");yield return request.SendWebRequest();
                if(eventRequest==request)eventRequest=null;
            }
        }
        public void StopEvents(){if(eventRequest!=null){eventRequest.Abort();eventRequest=null;}}
        public IEnumerator Guest(Action<GuestSession> ok,Action<string> fail)=>Request("POST","guest","{}",false,raw=>{
            var s=JsonUtility.FromJson<GuestSession>(raw);if(s==null||string.IsNullOrWhiteSpace(s.token)||s.property==null){fail("Invalid guest response.");return;}bearer=s.token;ok(s);
        },fail);
        public IEnumerator World(Action<WorldSnapshot> ok,Action<string> fail)=>Request("GET","world",null,false,raw=>ok(JsonUtility.FromJson<WorldSnapshot>(raw)),fail);
        public IEnumerator Me(Action<CitizenState> ok,Action<string> fail)=>Request("GET","me",null,true,raw=>ok(JsonUtility.FromJson<CitizenState>(raw)),fail);
        public IEnumerator Catalog(Action<Asset[]> ok,Action<string> fail)=>Request("GET","catalog",null,false,raw=>{
            // JsonUtility accepts top-level objects only, so wrap server's array.
            var trimmed=raw.Trim();var list=JsonUtility.FromJson<AssetList>(trimmed.StartsWith("[")?"{\"items\":"+trimmed+"}":trimmed);ok(list?.items??Array.Empty<Asset>());
        },fail);
        public IEnumerator Construct(BuildCommand command,Action<ConstructionResult> ok,Action<string> fail)=>Request("POST","construction",JsonUtility.ToJson(command),true,raw=>ok(JsonUtility.FromJson<ConstructionResult>(raw)),fail);
        public IEnumerator Interpret(string text,Action<NaturalResult> ok,Action<string> fail)=>Request("POST","interpret",JsonUtility.ToJson(new NaturalRequest{text=text}),true,raw=>ok(JsonUtility.FromJson<NaturalResult>(raw)),fail);
    }
}
