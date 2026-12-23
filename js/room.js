const {BoxGeometry,Vector3}=THREE;const _tempNormal = new Vector3();

function getUv( faceDirVector, normal, uvAxis, projectionAxis, radius, sideLength ) {

	const totArcLength = 2 * Math.PI * radius / 4;

	// length of the planes between the arcs on each axis
	const centerLength = Math.max( sideLength - 2 * radius, 0 );
	const halfArc = Math.PI / 4;

	// Get the vector projected onto the Y plane
	_tempNormal.copy( normal );
	_tempNormal[ projectionAxis ] = 0;
	_tempNormal.normalize();

	// total amount of UV space alloted to a single arc
	const arcUvRatio = 0.5 * totArcLength / ( totArcLength + centerLength );

	// the distance along one arc the point is at
	const arcAngleRatio = 1.0 - ( _tempNormal.angleTo( faceDirVector ) / halfArc );

	if ( Math.sign( _tempNormal[ uvAxis ] ) === 1 ) {

		return arcAngleRatio * arcUvRatio;

	} else {

		// total amount of UV space alloted to the plane between the arcs
		const lenUv = centerLength / ( totArcLength + centerLength );
		return lenUv + arcUvRatio + arcUvRatio * ( 1.0 - arcAngleRatio );

	}

}

class RoundedBoxGeometry extends BoxGeometry {

	constructor( width = 1, height = 1, depth = 1, segments = 2, radius = 0.1 ) {

		// ensure segments is odd so we have a plane connecting the rounded corners
		segments = segments * 2 + 1;

		// ensure radius isn't bigger than shortest side
		radius = Math.min( width / 2, height / 2, depth / 2, radius );

		super( 1, 1, 1, segments, segments, segments );

		// if we just have one segment we're the same as a regular box
		if ( segments === 1 ) return;

		const geometry2 = this.toNonIndexed();

		this.index = null;
		this.attributes.position = geometry2.attributes.position;
		this.attributes.normal = geometry2.attributes.normal;
		this.attributes.uv = geometry2.attributes.uv;

		//

		const position = new Vector3();
		const normal = new Vector3();

		const box = new Vector3( width, height, depth ).divideScalar( 2 ).subScalar( radius );

		const positions = this.attributes.position.array;
		const normals = this.attributes.normal.array;
		const uvs = this.attributes.uv.array;

		const faceTris = positions.length / 6;
		const faceDirVector = new Vector3();
		const halfSegmentSize = 0.5 / segments;

		for ( let i = 0, j = 0; i < positions.length; i += 3, j += 2 ) {

			position.fromArray( positions, i );
			normal.copy( position );
			normal.x -= Math.sign( normal.x ) * halfSegmentSize;
			normal.y -= Math.sign( normal.y ) * halfSegmentSize;
			normal.z -= Math.sign( normal.z ) * halfSegmentSize;
			normal.normalize();

			positions[ i + 0 ] = box.x * Math.sign( position.x ) + normal.x * radius;
			positions[ i + 1 ] = box.y * Math.sign( position.y ) + normal.y * radius;
			positions[ i + 2 ] = box.z * Math.sign( position.z ) + normal.z * radius;

			normals[ i + 0 ] = normal.x;
			normals[ i + 1 ] = normal.y;
			normals[ i + 2 ] = normal.z;

			const side = Math.floor( i / faceTris );

			switch ( side ) {

				case 0: // right

					// generate UVs along Z then Y
					faceDirVector.set( 1, 0, 0 );
					uvs[ j + 0 ] = getUv( faceDirVector, normal, 'z', 'y', radius, depth );
					uvs[ j + 1 ] = 1.0 - getUv( faceDirVector, normal, 'y', 'z', radius, height );
					break;

				case 1: // left

					// generate UVs along Z then Y
					faceDirVector.set( - 1, 0, 0 );
					uvs[ j + 0 ] = 1.0 - getUv( faceDirVector, normal, 'z', 'y', radius, depth );
					uvs[ j + 1 ] = 1.0 - getUv( faceDirVector, normal, 'y', 'z', radius, height );
					break;

				case 2: // top

					// generate UVs along X then Z
					faceDirVector.set( 0, 1, 0 );
					uvs[ j + 0 ] = 1.0 - getUv( faceDirVector, normal, 'x', 'z', radius, width );
					uvs[ j + 1 ] = getUv( faceDirVector, normal, 'z', 'x', radius, depth );
					break;

				case 3: // bottom

					// generate UVs along X then Z
					faceDirVector.set( 0, - 1, 0 );
					uvs[ j + 0 ] = 1.0 - getUv( faceDirVector, normal, 'x', 'z', radius, width );
					uvs[ j + 1 ] = 1.0 - getUv( faceDirVector, normal, 'z', 'x', radius, depth );
					break;

				case 4: // front

					// generate UVs along X then Y
					faceDirVector.set( 0, 0, 1 );
					uvs[ j + 0 ] = 1.0 - getUv( faceDirVector, normal, 'x', 'y', radius, width );
					uvs[ j + 1 ] = 1.0 - getUv( faceDirVector, normal, 'y', 'x', radius, height );
					break;

				case 5: // back

					// generate UVs along X then Y
					faceDirVector.set( 0, 0, - 1 );
					uvs[ j + 0 ] = getUv( faceDirVector, normal, 'x', 'y', radius, width );
					uvs[ j + 1 ] = 1.0 - getUv( faceDirVector, normal, 'y', 'x', radius, height );
					break;

			}

		}

	}

}

const T=THREE,V=(...p)=>new T.Vector3(...p),pi=Math.PI,s=Math.sin,c=Math.cos
if(!document.createElement('canvas').getContext('webgl2')&&!document.createElement('canvas').getContext('webgl')){
document.body.innerHTML='<main style="padding:6vh 5vw;text-align:center"><h1>My Room</h1><img style="max-width:100%;max-height:60vh" src="assets/room-tour.jpg" alt="A miniature of my room"><p>Enable WebGL to explore the room in 3D.</p><a href="index.html#projects">Back to projects</a></main>'
throw new Error('WebGL unavailable')}
const scene=new T.Scene,cam=new T.OrthographicCamera(-1,1,1,-1,.01,80),renderer=new T.WebGLRenderer({alpha:true,antialias:true})
const cv=renderer.domElement;document.body.prepend(cv);renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap
renderer.shadowMap.autoUpdate=false
function group(x=0,y=0,z=0,a=0,parent=scene){let g=new T.Group;parent.add(g);g.position.set(x,y,z);g.rotation.y=a;return g}
const mats={},geos={}
function mesh(g,geo,col,x,y,z){
let m=col.isMaterial?col:(mats[col]??=new T.MeshStandardMaterial({color:col,roughness:.8})),o=new T.Mesh(geo,m);g.add(o);o.position.set(x,y,z);o.castShadow=o.receiveShadow=!m.transparent;return o}
function box(g,x,y,z,w,h,d,col,r=0){let k=[w,h,d,r];return mesh(g,geos[k]??=(r?new RoundedBoxGeometry(w,h,d,2,r):new T.BoxGeometry(w,h,d)),col,x,y,z)}
function ball(g,x,y,z,w,h,d,col){let o=mesh(g,geos.b??=new T.SphereGeometry(1,24,16),col,x,y,z);o.scale.set(w,h,d);return o}
function cyl(g,x,y,z,r,h,col,r2=r){let k='c'+[r,r2,h];return mesh(g,geos[k]??=new T.CylinderGeometry(r,r2,h,32),col,x,y,z)}
function wire(g,p,r,col){return mesh(g,new T.TubeGeometry(new T.CatmullRomCurve3(p.map(t=>V(...t))),24,r,8),col,0,0,0)}
function ring(g,x,y,z,r,b,col){return mesh(g,new T.TorusGeometry(r,b,10,44),col,x,y,z)}
let seed=37;function rand(){return (seed=seed*16807%2147483647)/2147483647}
function paint(fn,w=512,h=w){let e=document.createElement('canvas');e.width=w;e.height=h;fn(e.getContext('2d'),w,h);let t=new T.CanvasTexture(e);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t}
function tex(fn,w,h){return new T.MeshStandardMaterial({map:paint(fn,w,h)})}
const soft=paint(q=>{let a=q.createRadialGradient(256,256,0,256,256,256);a.addColorStop(0,'white');a.addColorStop(.52,'#ffffff86');a.addColorStop(1,'#ffffff00');q.fillStyle=a;q.fillRect(0,0,512,512)})
function shade(g,x,y,z,w,d,opacity=.38,color=0x352d22){let o=mesh(g,new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:soft,color,transparent:true,opacity,depthWrite:false}),x,y,z);o.rotation.x=-pi/2;return o}
const ink=0x252523,black=0x111110,metal=0x50504e,white=0xfffaf1,lav=0xc7c4bd,wall=0xfbf8ee
let hemi=new T.HemisphereLight(0xfffdf6,0xd5ccbc,1.76),sun=new T.DirectionalLight(0xfff5e3,2.25);scene.add(hemi,sun);sun.position.set(-3,6,4);sun.castShadow=true
Object.assign(sun.shadow.camera,{left:-3.6,right:3.6,top:3.6,bottom:-3.6,near:.1,far:17});sun.shadow.mapSize.set(2048,2048);sun.shadow.radius=5;sun.shadow.normalBias=.005;sun.shadow.bias=-.00025
function point(x,y,z,col,p,d){let l=new T.PointLight(col,p,d);l.position.set(x,y,z);scene.add(l);return l}
let glow=point(1,1.43,.96,0xffad64,.36,2),rgb=point(1.2,1.16,-.51,0xffe2ab,.16,1.5),sky=point(-.5,1.5,-1.24,0xffdbab,.6,2.3)
shade(scene,.08,-.21,.06,6.7,6.6,.33);shade(scene,0,-.208,0,5.3,5.4,.48)
box(scene,0,-.1,0,3.56,.2,3.86,0xab9982,.055)
for(let i=0;i<5;i++)for(let j=0;j<6;j++)box(scene,(i-2)*.7,0,(j-2.5)*.635,.698,.04,.633,[0xdfdbd2,0xe9e6dc,0xe3dfd5][(i+j)%3],.005)
const left=group(-1.7,0,0,pi/2),right=group(1.7,0,0,-pi/2),back=group(0,0,-1.85)
for(let g of [left,right,back]){let w=g===back?3.54:3.7
box(g,0,1.32,0,w,2.66,.14,wall,.023);box(g,0,.078,.08,w,.12,.036,white,.009);box(g,0,2.65,0,w,.04,.155,0xd7cbba,.01)
for(let i=-1;i<=1;i++)shade(g,i,.021,.11,2,.42,.19)}
for(let i=0;i<5;i++){
let a=shade(back,-1.43+i*.71,.177,.073,1.57,.69,.18);a.rotation.x=0
let b=shade(right,-1.42+i*.71,.17,.073,1.48,.64,.18);b.rotation.x=0}
let rug=tex(q=>{q.fillStyle='#645e55';q.fillRect(0,0,512,512);for(let i=0;i<90000;i++){q.fillStyle=rand()<.5?'#241e1842':'#f7e5c632';q.fillRect(rand()*512,rand()*512,1+rand()*3,5)}})
box(scene,-.46,.039,.51,1.51,.04,1.99,rug,.019)
for(let j of [-1,1])for(let i=0;i<74;i++)box(scene,-1.19+i*.02,.035,.51+j, .012,.012,.06+rand()*.04,0x877e6d)
const glass=new T.MeshBasicMaterial({color:0xfff2cc})
box(back,-.51,1.58,.092,1.84,1.69,.06,white);box(back,-.51,1.58,.126,1.76,1.61,.02,glass)
for(let i of [-1,0,1])box(back,-.51+i*.86,1.58,.15,.035,1.63,.03,white)
box(back,-.51,1.58,.15,1.75,.035,.03,white)
cyl(back,-.51,2.45,.206,.017,2.14,metal).rotation.z=pi/2
let curtains=[]
for(let j of [-1,1]){
let g=group(-.51+j*.97,0,.22,0,back);curtains.push(g)
let geo=new T.PlaneGeometry(.89,1.82,128,34),p=geo.attributes.position
for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),t=x*48;p.setXYZ(i,x*(1-.055*y),y+.014*c(t),.048*s(t)+.008*c(2*t)+.025*c(y*4))}
geo.computeVertexNormals();mesh(g,geo,fabric(0xcfbda0),-j*.44,1.5,0)
for(let i=0;i<7;i++)ring(g,-j*(.045+i*.13),2.43,0,.036,.009,white).rotation.y=pi/2
}
box(left,-.16,2.23,.196,1.19,.35,.26,white,.053);box(left,-.16,2.141,.324,1.05,.066,.014,metal,.007)
box(left,-.16,2.15,.337,1.04,.018,.026,white)
box(left,-.16,1.47,.105,1.08,.78,.045,metal,.015);box(left,-.16,1.47,.13,1.04,.74,.021,white)
for(let i=0;i<3;i++)box(left,-.5+i*.14,1.72,.15,.109,.103,.01,[0xff97aa,0xffdd72,lav][i])
const bed=group(-.54,0,-1.19)
shade(bed,0,.022,0,3,1.65,.74)
for(let x of [-.91,.91])for(let z of [-.43,.43])cyl(bed,x,.14,z,.036,.25,ink)
box(bed,0,.267,0,2.08,.21,1.05,ink,.055);box(bed,-1.005,.53,0,.105,.93,1.08,ink,.052)
function fabric(color,knit=false){
const t=paint(q=>{q.fillStyle='#f8f8f8';q.fillRect(0,0,512,512)
for(let i=0;i<512;i+=4){q.fillStyle='#1111110b';q.fillRect(i,0,1,512);q.fillRect(0,i,512,1)}
if(knit)for(let i=0;i<512;i+=16)for(let j=0;j<512;j+=8){
q.strokeStyle='#40393136';q.lineWidth=2.5;q.beginPath();q.moveTo(i,j);q.lineTo(i+8,j+5);q.lineTo(i+16,j);q.stroke()}
for(let i=0;i<34000;i++){q.fillStyle=rand()<.5?'#20170013':'#ffffff55';q.fillRect(rand()*512,rand()*512,2,2)}})
t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(2,3)
return new T.MeshStandardMaterial({color,map:t,bumpMap:t,bumpScale:.0016,roughness:.94,side:T.DoubleSide})}
let sheet=fabric(0xfffdf6),throwMat=fabric(0x9b8369,true)
const quilt=group(.617,0,0,0,bed)
box(bed,.025,.42,0,2.01,.213,1.08,white,.084)
function cloth(g,material,surface,n=94,m=114){
let geo=new T.PlaneGeometry(1,1,n,m),p=geo.attributes.position
for(let i=0;i<p.count;i++){let u=p.getX(i)+.5,v=.5-p.getY(i);p.setXYZ(i,...surface(u,v))}
geo.computeVertexNormals();return mesh(g,geo,material,0,0,0)}
function drape(u,v,throwing){
let x=u-.5,t=(v-.5)*(throwing?1.68:1.44),d=Math.abs(t),bend=Math.max(0,d-.455),a=Math.min(pi/2,bend/.113)
let z=Math.sign(t)*(Math.min(d,.455)+.113*s(a))
let fold=.014*s(27*u+2*c(6*v))+.006*c(53*u-9*v)+.006*s(77*u+6*v)
let y=(throwing?.677:.609)-.113*(1-c(a))-Math.max(0,bend-.113*pi/2)
if(throwing){y+=fold+.011*c(12*v)+.018*c(5*u);z+=Math.sign(t)*(.047+.5*fold)*s(a);x=x*.705+.034*c(v*8)}
else{y+=.013*c(6*u+7*v)+.006*s(49*u+6*v)+.012*Math.abs(s(6*pi*u)*s(4*pi*v))-.058*Math.pow(Math.abs(2*x),10);x=1.52*x+.232;z+=fold*s(a)}
return [x,y,z]}
cloth(bed,sheet,(u,v)=>drape(u,v,false));cloth(quilt,throwMat,(u,v)=>drape(u,v,true))
for(let u of [.079,.105,.895,.921])wire(quilt,Array.from({length:61},(_,i)=>drape(u,i/60,true)),.005,white)
for(let i=0;i<45;i++){let [x,y,z]=drape(i/44,1,true);wire(quilt,[[x,y,z],[x+.003,y-.026,z],[x+.008*s(i),y-.052-rand()*.018,z-.004]],.0036,throwMat)}
function pillow(x,y,z,w,h,d,angle,mat){
let g=group(x,y,z,0,bed);g.rotation.z=angle
function point(u,v,j){let a=u*2-1,b=v*2-1,p=Math.max(0,(1-a*a)*(1-b*b))
return [a*w*.5*(1-.074*(1-b*b)),j*h*.5*(p**.43+.055*s(25*b+4*a)*p**.27),b*d*.5*(1-.07*(1-a*a))]}
for(let j of [-1,1])cloth(g,mat,(u,v)=>point(u,v,j),46,56)
let path=[];for(let i=0;i<=40;i++){let t=i/10;path.push(point(Math.min(1,t,4-t),Math.max(0,Math.min(1,t-1,3-t)),1))}wire(g,path,.006,mat)}
pillow(-.745,.736,0,.55,.255,.885,-1.03,sheet)
pillow(-.545,.697,.045,.46,.24,.715,-.61,fabric(0xd9c7ad,true))
pillow(-.365,.699,.082,.303,.194,.48,-.73,fabric(0x45423c,true))
shade(bed,-.345,.635,.09,.49,.695,.31)

let table=group(-1.35,0,-.242)
for(let y of [.21,.56])box(table,0,y,0,.5,.034,.41,white,.012)
for(let x of [-.206,.206])for(let z of [-.16,.16])box(table,x,.29,z,.031,.54,.031,white).rotation.z=x*.45
cyl(table,0,.71,0,.12,.26,white,.146);cyl(table,0,.846,0,.045,.02,metal)
cyl(table,.173,.72,0,.092,.075,0xfd8340).rotation.x=pi/2
cyl(table,.173,.72,.04,.072,.012,ink).rotation.x=pi/2
box(table,0,.26,0,.19,.061,.15,black,.026)
const desk=group(1.7,0,0,-pi/2)
box(desk,-.2,.76,.423,2.26,.062,.705,white,.018);box(desk,-1.523,.76,.607,.43,.062,1.081,white,.018)
for(let x of [-1.69,.877])box(desk,x,.39,.44,.056,.74,.646,white,.013)
box(desk,-1.51,.39,1.09,.4,.74,.049,white)
box(desk,.232,.678,.454,1.325,.108,.61,white,.009)
box(desk,.161,.798,.432,1.32,.012,.624,ink,.006)
function sunset(n){return new T.MeshBasicMaterial({map:paint((q,w,h)=>{
let a=q.createLinearGradient(0,0,0,h);['#393731','#9c876b','#e4bd88','#ffe2a6'].forEach((v,i)=>a.addColorStop(i/3,v));q.fillStyle=a;q.fillRect(0,0,w,h)
q.fillStyle='#fff1b6';q.beginPath();q.arc(512-n*w,157,68,0,7);q.fill()
for(let i=0;i<85;i++)q.fillRect(rand()*w,rand()*110,2,2)
for(let j=0;j<4;j++){q.fillStyle=['#ac8863','#765c48','#493e34','#231f1a'][j];for(let i=0;i<w;i+=3){let x=i+n*w;q.fillRect(i,147+32*j+38*c((x-512)*.009+j)+16*s(.036*x+j)+rand()*6,3,h)}}
},512,288)})}
let screens=[]
for(let j of [-1,1]){
let g=group(.108+j*.322,1.212,.302,-j*.228,desk)
box(g,0,-.25,-.044,.037,.294,.044,metal);box(g,0,-.396,0,.26,.018,.184,metal,.008)
box(g,0,0,0,.644,.382,.046,black,.018)
let m=sunset((j+1)/2);screens.push([box(g,0,0,.024,.618,.353,.005,m),m])
if(j===1){box(g,0,.2,0,.084,.032,.055,ink,.013);cyl(g,0,.2,.03,.011,.009,black).rotation.x=pi/2}
wire(g,[[0,-.18,-.03],[.05,-.33,-.02],[0,-.4,.15]],.005,ink)}
let keys=group(.073,.82,.621,0,desk);box(keys,0,0,0,.452,.028,.16,black,.013)
for(let i=0;i<15;i++)for(let j=0;j<5;j++)if(j!==4||i<4||i>9)box(keys,(i-7)*.029,.018,(j-2)*.029,.024,.014,.024,i===0||i===14?lav:metal,.003)
box(keys,-.012,.018,.058,.17,.014,.024,lav)
ball(desk,.481,.822,.593,.043,.032,.067,metal)
box(right,.04,1.755,.158,1.159,.09,.16,ink,.018)
for(let i of [-1,1])cyl(right,.04+i*.49,1.754,.24,.033,.009,black).rotation.x=pi/2
wire(right,[[.492,1.74,.11],[.52,1.33,.124],[.45,.8,.11]],.005,ink)
let pc=group(-.815,1.057,.405,-.08,desk)
box(pc,0,0,0,.282,.528,.532,black,.024)
const glassPanel=box(pc,.174,0,0,.005,.46,.474,new T.MeshStandardMaterial({color:0x484842,transparent:true,opacity:.28}))
let inside=group(.143,0,0,pi/2,pc)
box(inside,0,0,0,.46,.45,.002,ink)
box(inside,.037,.057,.002,.325,.283,.003,0x373732)
for(let j=0;j<9;j++)box(inside,.145,.01+j*.012,.005,.078,.004,.005,metal)
box(inside,0,-.17,.006,.451,.095,.015,black,.005)
box(inside,.05,-.053,.01,.338,.051,.019,black,.005)
box(inside,.041,-.055,.021,.247,.004,.004,0xd12a49)
let leds=new T.MeshBasicMaterial({color:0xfff3da})
for(let j of [-1,0,1]){cyl(pc,0,j*.16,.27,.075,.013,metal).rotation.x=pi/2;ring(pc,0,j*.16,.28,.067,.005,leds);ball(pc,0,j*.16,.277,.023,.023,.009,black)}
for(let [x,y,r] of [[.044,.091,.066],[.164,.158,.044]]){
cyl(inside,x,y,.012,r,.018,black).rotation.x=pi/2;ring(inside,x,y,.022,r*.92,.003,leds)
for(let j=0;j<9;j++){let a=j*.698;ball(inside,x+r*.53*s(a),y+r*.53*c(a),.023,.009,r*.34,.003,metal).rotation.z=-a-.38}
ball(inside,x,y,.025,.014,.014,.003,ink)}
for(let x of [-.06,-.085]){box(inside,x,.09,.014,.018,.15,.01,black);box(inside,x,.09,.021,.005,.135,.004,leds)}
for(let y of [-.16,0,.16])for(let j=0;j<9;j++){let a=j*.698;ball(pc,.042*s(a),y+.042*c(a),.28,.009,.024,.003,ink).rotation.z=-a-.36}
for(let j=0;j<15;j++)box(pc,0,.264,j*.023-.15,.19,.002,.009,metal)
for(let x of [-.09,.09])for(let z of [-.19,.19])cyl(pc,x,-.265,z,.025,.012,ink)

box(desk,-1.144,.955,.242,.27,.33,.31,ink,.016);box(desk,-1.14,1.2,.19,.209,.172,.08,white,.016)
box(desk,-1.113,1.166,.338,.131,.098,.044,0xff7126,.007)
let peg=group(1.018,1.681,-1.67)
let dots=tex(q=>{q.fillStyle='#fff9ec';q.fillRect(0,0,512,512);q.fillStyle='#a08a87';for(let i=0;i<22;i++)for(let j=0;j<18;j++)q.fillRect(i*23+11,j*28+9,5,12)})
box(peg,0,0,0,.955,.846,.052,dots,.024)
for(let j of [-1,1])box(peg,j*.236,-j*.306,.102,.431,.035,.159,white,.012)
box(peg,-.306,.262,.196,.126,.122,.008,0xff6385).rotation.z=.13
for(let i=0;i<3;i++)box(peg,-.3,.28-i*.021,.202,.079,.004,.004,0xb8496e).rotation.z=.13


cyl(peg,.01,0,.071,.081,.078,white).rotation.x=pi/2;cyl(peg,.01,0,.113,.061,.01,metal).rotation.x=pi/2
box(peg,.318,.029,.08,.142,.138,.113,white,.016)
for(let i=0;i<4;i++)cyl(peg,.278+i*.022,.154,.081,.009,.157,[ink,lav,0xff9634,ink][i]).rotation.z=i*-.15+.21
let pad=group(.229,-.218,.124,0,peg)
const pads=[]
box(pad,0,0,0,.22,.111,.076,ink,.038)
for(let j of [-1,1]){
ball(pad,j*.094,-.022,0,.043,.081,.044,ink).rotation.z=j*.412
ball(pad,j*.082,.011,0,.047,.049,.044,ink)
box(pad,j*.071,.055,-.006,.066,.014,.039,black,.006)
let x=j===-1?-.083:.034,y=j===-1?.015:-.021
ring(pad,x,y,.043,.021,.002,metal)
cyl(pad,x,y,.046,.014,.014,black).rotation.x=pi/2
cyl(pad,x,y,.054,.018,.006,metal).rotation.x=pi/2
ball(pad,x,y,.058,.015,.015,.003,black)
ball(pad,j*.021,.012,.04,.007,.007,.004,metal)}
for(let a of [0,pi/2])box(pad,-.035,-.022,.043,.014,.042,.012,metal,.003).rotation.z=a
ring(pad,-.035,-.022,.041,.021,.002,black)
ball(pad,0,.037,.035,.012,.012,.006,white)
for(let a of [-.75,.75])box(pad,0,.037,.041,.003,.021,.001,ink).rotation.z=a
for(let i=0;i<4;i++){
let a=i*pi/2,m=tex(q=>{q.fillStyle='#101010';q.fillRect(0,0,512,512);q.font='bold 350px Arial';q.fillStyle=['#ff5343','#ffcc42','#f4f4f4','#7cdb58'][i];q.textAlign='center';q.fillText('BYXA'[i],256,378)})
let k=cyl(pad,.083+.024*c(a),.013+.024*s(a),.046,.011,.009,m);k.rotation.x=pi/2;k.rotation.y=pi/2;pads.push(k)}

function plant(g,x,y,z,k){let a=group(x,y,z,0,g);a.scale.setScalar(k);cyl(a,0,.088,0,.109,.17,0xb86938,.079);cyl(a,0,.161,0,.117,.038,0xe59451);cyl(a,0,.182,0,.102,.01,0x543847)
for(let i=0;i<25;i++){let t=i*2.4,r=rand()*.107,b=group(r*s(t),.246+rand()*.102,r*c(t),t,a);ball(b,0,0,0,.029,.175-r*.57,.017,[0x478254,0x86aa4d,0x296554][i%3]).rotation.x=r*8}}
plant(peg,-.179,.325,.1,.429);plant(desk,-1.533,.789,.94,1.07)
let phones=group(-1.305,1.036,.69,-1.08,desk)
cyl(phones,0,-.049,0,.012,.375,metal);cyl(phones,0,-.232,0,.097,.018,ink)
wire(phones,[[-.11,0,0],[-.09,.112,0],[0,.15,0],[.09,.112,0],[.11,0,0]],.019,ink)
for(let j of [-1,1]){ball(phones,j*.105,0,0,.043,.081,.068,black);ball(phones,j*.134,0,0,.023,.065,.054,0xbc2840)}
for(let j of [-1,1]){
let cup=group(j*.145,0,0,j*pi/2,phones)
ring(cup,0,0,.002,.049,.006,0xdd3445).scale.y=1.25
ball(cup,0,0,.01,.048,.061,.014,ink)
wire(cup,[[-.049,0,0],[-.047,.062,-.01],[0,.091,-.031],[.047,.062,-.01],[.049,0,0]],.005,0xdb3040)}
wire(phones,[[-.129,-.03,-.027],[-.139,-.063,-.09],[-.052,-.068,-.146]],.006,black)
ball(phones,-.052,-.068,-.146,.026,.014,.014,ink)
box(desk,-1.19,.814,.941,.266,.046,.195,metal,.012).rotation.y=-.12
cyl(desk,.837,.88,.61,.044,.179,0x86867e);cyl(desk,.837,.976,.61,.029,.034,white)
let lamp=new T.MeshBasicMaterial({color:0xffe6ac})
cyl(desk,1.016,.04,.18,.132,.039,ink);cyl(desk,1.016,.89,.18,.016,1.7,ink);let bulb=cyl(desk,1.016,1.084,.19,.012,1.3,lamp)
const cart=group(1.185,0,1.402,-1.38)
box(cart,0,.694,0,.71,.058,.443,ink,.028)
for(let i of [-1,1]){box(cart,i*.293,.084,0,.044,.039,.418,metal);box(cart,i*.293,.376,-.098,.042,.596,.042,metal)
for(let j of [-1,1])ball(cart,i*.293,.054,j*.183,.026,.042,.042,ink)}
box(cart,0,.093,-.1,.61,.038,.042,metal)
box(cart,.075,.737,.045,.384,.024,.261,lav,.011);box(cart,.075,.751,.004,.342,.006,.116,ink);box(cart,.075,.751,.115,.139,.005,.079,0x928e85)
let lid=group(.075,.743,-.086,0,cart);lid.rotation.x=-.25;box(lid,0,.12,0,.384,.24,.015,metal,.007);let laptop=sunset(0);screens.push([box(lid,0,.12,.01,.361,.218,.005,laptop),laptop])
cyl(cart,-.235,.878,-.058,.052,.31,black,.046);cyl(cart,-.235,1.04,-.058,.055,.039,metal)
let chair=group(.378,0,-.012,-1.32)
cyl(chair,0,.305,0,.038,.412,ink)
for(let i=0;i<5;i++){let a=group(0,0,0,i*pi*.4,chair);box(a,0,.134,.151,.049,.046,.342,ink,.018).rotation.x=.21;ball(a,0,.065,.31,.034,.046,.046,black)}
box(chair,0,.507,0,.55,.125,.526,ink,.061)
box(chair,0,.841,.238,.519,.689,.114,ink,.056).rotation.x=.162
box(chair,0,1.217,.297,.329,.2,.112,black,.055).rotation.x=.17
for(let j of [-1,1]){box(chair,j*.289,.617,0,.034,.258,.059,metal);box(chair,j*.289,.746,0,.076,.044,.32,ink,.019)}
shade(chair,0,.061,0,1,1,.53);shade(cart,0,.023,0,1.3,.87)
for(let j of [-1,1]){box(chair,j*.107,1.133,.288,.029,.174,.032,metal);shade(desk,.108+j*.32,.807,.31,.56,.31,.66)}
shade(desk,-.82,.792,.43,.65,.89,.7);shade(desk,-1.52,.793,.93,.42,.42,.6)
shade(table,0,.58,0,.48,.41,.52);shade(bed,-.64,.539,0,.78,1.04,.49)
shade(table,0,.023,0,.87,.72,.43)
for(let j=0;j<3;j++)shade(desk,-.78+j*.69,.023,.28,1.7,1.51,.39)
for(let j=0;j<3;j++){let a=shade(back,1.63,.52+j*.79,.074,1.25,1.08,.145);a.rotation.x=0}
for(let j=0;j<3;j++){let a=shade(right,-1.765,.52+j*.79,.074,1.25,1.08,.145);a.rotation.x=0}
for(let j of [-1,1]){let o=shade(right,.108+j*.322,1.196,.074,1.12,.79,.34);o.rotation.x=0}
let ps=shade(back,1,1.65,.075,1.55,1.34,.39);ps.rotation.x=0
for(let i=0;i<4;i++)shade(bed,-.78+i*.52,.023,0,1.25,1.54,.3)
shade(desk,.1,.807,.633,.71,.245,.5)
shade(desk,.485,.807,.59,.185,.224,.64)
shade(desk,-1.301,.792,.69,.31,.34,.59)
shade(bed,-.68,.537,0,.91,1.26,.45)
const $=x=>document.querySelector(x),I={
Room:'M12 2 2 7v10l10 5 10-5V7L12 2Zm0 20V12L2 7m10 5 10-5M7 4.5l10 5',
Desk:'M4 4h16q2 0 2 2v10H2V6q0-2 2-2M12 16v4m-4 0h8',
Bed:'M2 19V5m0 11h20v3m0-3v-5q0-2-3-2h-8v7M8 11a2 2 0 1 0-4 0 2 2 0 0 0 4 0',
Pegboard:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
Day:'M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',
Night:'M21 14A9 9 0 0 1 10 3a8 8 0 0 0 11 11Z',
Fullscreen:'M3 9V4h5m8 0h5v5m0 6v5h-5m-8 0H3v-5',
Plus:'M5 12h14M12 5v14',Minus:'M5 12h14',Reset:'M3 10a9 9 0 1 1 2 8M3 4v6h6',
Drag:'M5 9C-4 17 13 21 21 15l-4-2m4 2-1 4M19 10C20 7 16 5 10 5L6 6m0 0 3-3M6 6l3 2'}
function icon(n){return '<svg viewBox="0 0 24 24"><path d="'+I[n]+'"/></svg>'}
function btn(g,n,f,label=n){let b=document.createElement('button');b.innerHTML=icon(n);b.title=label;b.setAttribute('aria-label',label);b.onclick=f;$(g).append(b);return b}
let initialDark=false;try{initialDark=sessionStorage.getItem('portfolio-theme')==='dark'}catch{}
let night=initialDark,open=false,on=true,turned=false,current=0
const views=[['Room',-.692,.519,6.13,0,1.28,0],['Desk',-1.37,.296,2.38,1.232,1.046,.003,'Tap the tower for my build, or try the screens and lamp.'],['Bed',.55,.555,3.36,-.55,.993,-.926,'Tap the throw to change the bedding palette.'],['Pegboard',-.26,.166,1.88,.986,1.479,-1.526,'Try the Xbox controller or test the HyperX Cloud headphones.']]
let state=views[0].slice(1,7),goal=[...state],spots=[],tabs=[],dirty=true
const info=$('#info'),action=$('#action')
function update(){extras();
tabs.forEach((t,i)=>t.classList.toggle('active',current===i))
$('header>div').style.visibility=current?'hidden':'';info.hidden=!current;$('#hint').style.visibility=current?'hidden':''
if(current){$('#info strong').textContent=views[current][0];$('#info p').textContent=views[current][7];action.textContent=['',on?'Turn screens off':'Turn screens on',open?'Close curtains':'Open curtains',"Play controller"][current]}
dirty=true}
function go(i){if(gear>=0)exitGear();current=i;goal=views[i].slice(1,7);update()}
action.onclick=()=>{if(current===1){on=!on;screens.forEach(([b,m])=>b.material=on?m:mats[black])}if(current===2)open=!open;if(current===3)inspect(2);lighting();update()}
$('#close').onclick=()=>go(0)
views.forEach(([n],i)=>{let b=btn('nav',n,()=>go(i));b.append(n);tabs.push(b)
if(i){let t=btn('body','Plus',()=>go(i),n);t.className='spot';spots.push([t,[null,V(1.32,1.5,.1),V(-.796,.792,-.88),V(.93,1.78,-1.54)][i]])}})
$('#hint').innerHTML=icon('Drag')+'Drag to rotate · Tap objects'
const day=btn('#light','Day',()=>{night=false;lighting()}),moon=btn('#light','Night',()=>{night=true;lighting()})
function lighting(){try{sessionStorage.setItem('portfolio-theme',night?'dark':'light')}catch{}document.body.classList.toggle('dark',night);day.classList.toggle('active',!night);moon.classList.toggle('active',night)
hemi.intensity=night?.68:1.54;hemi.color.set(night?0xf3d3af:0xfffdf6);sun.color.set(night?0xffd2a4:0xfff5e3);sun.intensity=night?.55:2.25;sky.color.set(night?0xebaa63:0xffdbab);sky.intensity=night?1.2:.6;glass.color.set(night?0x3e372d:0xfff2cc);rgb.intensity=(turned?1.55:.16)+(night?.59:0);leds.color.set(turned?0xffa144:0xfff3da);rgb.color.set(turned?0xff812a:0xffe2ab);glow.intensity=lampOn?(night?2:.36):0;dirty=true}
btn('#full','Fullscreen',()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen())
function zoom(f){if(gear>=0){distance=T.MathUtils.clamp(distance*f,.65,1.8);dirty=true;return}goal[2]=Math.min(7,Math.max(1.15,goal[2]*f))}
btn('#zoom','Minus',()=>zoom(1.14),'Zoom out');btn('#zoom','Plus',()=>zoom(.87),'Zoom in');btn('#zoom','Reset',()=>go(0),'Reset view')
cv.onwheel=e=>{e.preventDefault();zoom(Math.exp(e.deltaY*.001))};let pts=new Map()
cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);pts.set(e.pointerId,e)}
cv.onpointermove=e=>{let a=pts.get(e.pointerId);if(!a)return
if(pts.size===1&&gear>=0){yaw+=(e.clientX-a.clientX)*.01;pitch=T.MathUtils.clamp(pitch+(e.clientY-a.clientY)*.01,-1.5,1.5);dirty=true}else if(pts.size===1){goal[0]=Math.max(-1.59,Math.min(1.59,goal[0]-(e.clientX-a.clientX)*.008));goal[1]=Math.max(.04,Math.min(1.44,goal[1]+(e.clientY-a.clientY)*.006))}
else{let b=[...pts.values()].find(v=>v!==a),dist=v=>Math.hypot(b.clientX-v.clientX,b.clientY-v.clientY);zoom(dist(a)/Math.max(1,dist(e)))}
pts.set(e.pointerId,e)}
cv.onlostpointercapture=e=>pts.delete(e.pointerId)
onkeydown=e=>{if(gear>=0){if(e.key==='Escape')exitGear();return}if(e.key==='Escape')go(0);if(e.key==='ArrowRight'||e.key==='ArrowLeft')goal[0]=T.MathUtils.clamp(goal[0]+(e.key==='ArrowRight'?.15:-.15),-1.59,1.59)}
onresize=()=>{renderer.setPixelRatio(Math.min(2,devicePixelRatio));renderer.setSize(innerWidth,innerHeight);dirty=true}
let lastWall;left.traverse(o=>o.castShadow=false);function draw(){if(gear>=0)return renderGear();
let [a,b,h,x,y,z]=state,ar=innerWidth/innerHeight,mobile=innerWidth<761
h*=Math.max(1,(current===1?1.2:current?.98:.932)/ar)
if(!current&&innerHeight<790&&!mobile)h*=1.04;let t=V(x,y,z);cam.position.copy(t).addScaledVector(V(s(a)*c(b),s(b),c(a)*c(b)),12);cam.lookAt(t)
let off=current?(mobile?-.056:.066):-.037
cam.top=h*(.5+off);cam.bottom=h*(-.5+off);cam.right=h*ar*.5;cam.left=-cam.right;cam.updateProjectionMatrix()
left.visible=a>.22;right.visible=a<.025;chair.visible=!(current===2||current===1);desk.visible=cart.visible=current!==2;if(lastWall!==left.visible+":"+current+right.visible){renderer.shadowMap.needsUpdate=true;lastWall=left.visible+":"+current+right.visible}
renderer.render(scene,cam)
for(let [el,p] of spots){let v=p.clone().project(cam);el.hidden=!!current;el.style.display=current?'none':'flex';el.style.left=(v.x+1)*50+'%';el.style.top=(1-v.y)*50+'%'}}
function frame(){let change=dirty;dirty=false
state=state.map((v,i)=>{let d=goal[i]-v;if(!d)return v;change=true;return Math.abs(d)<.0004?goal[i]:v+d*.15})
for(let g of curtains){let d=(open?.36:1)-g.scale.x;if(Math.abs(d)>.001){g.scale.x+=.14*d;renderer.shadowMap.needsUpdate=true;change=true}}
if(Math.abs(chair.rotation.y-spin)>.001){chair.rotation.y+=(spin-chair.rotation.y)*.105;change=true;renderer.shadowMap.needsUpdate=true}
if(change)draw();requestAnimationFrame(frame)}
let gear=-1,yaw=0,pitch=0,distance=1,spin=chair.rotation.y,lampOn=true,palette=0
const panel=$('#gearBox'),studio=new T.Scene,stand=group(0,0,0,0,studio),ray=new T.Raycaster
const fill=new T.DirectionalLight(0xffeedc,2.4),rim=new T.DirectionalLight(0xffd394,2.1)
fill.position.set(4,6,3);rim.position.set(-4,3,-3);studio.add(fill,rim,new T.HemisphereLight(0xffffff,0xdccab1,1.71))
const models=[pc,phones,pad].map((g,i)=>{let o=g.clone();stand.add(o);o.rotation.set(0,0,0);o.position.set(0,i===1?-.119:0,0);o.scale.setScalar([1,1.85,2.65][i]);return o})
models[1].children.slice(0,2).forEach(o=>o.visible=false)
let pane=models[0].children[pc.children.indexOf(glassPanel)]
let keyModels=pads.map(k=>models[2].children[pad.children.indexOf(k)])
const shadow=shade(studio,0,-.39,0,1.15,.65,.24)
function renderGear(){
let ar=innerWidth/innerHeight,small=innerWidth<=760&&innerHeight>550
let h=distance*(small?Math.max(2.39,.99/ar):Math.max(1.22,1.73/ar))
let dx=small?0:-h*ar*.211,dy=small?-h*.214:0
cam.position.set(0,0,5);cam.lookAt(0,0,0)
cam.left=dx-h*ar/2;cam.right=dx+h*ar/2;cam.top=dy+h/2;cam.bottom=dy-h/2;cam.updateProjectionMatrix()
stand.rotation.set(pitch,yaw,0,'XYZ');renderer.render(studio,cam)}
function button(place,name,fn){let b=document.createElement('button');b.textContent=name;b.onclick=fn;$(place).append(b);return b}
const specs=[['CPU','Ryzen 5 5600'],['GPU','Radeon RX 9060 XT · 16 GB'],['RAM','16 GB DDR4']]
const selectors=['My PC','Headphones','Controller'].map((n,i)=>button('#options',n,()=>inspect(i)))
function inspect(i){
gear=i;document.body.classList.add('gear');panel.hidden=false;panel.scrollTop=0;$('#tip').hidden=true
yaw=[-.86,2.46,-.18][i];pitch=[.25,.12,.18][i];distance=1
models.forEach((m,j)=>{m.visible=i===j;selectors[j].classList.toggle('active',i===j)})
$('#gearBox h2').textContent=['My PC build','HyperX Cloud','Xbox controller'][i]
$('#details').innerHTML=[ '<dl>'+specs.map(([n,d])=>'<div><dt>'+n+'</dt><dd>'+d+'</dd></div>').join('')+'</dl>', '<p>Check the left and right channels with a short chime.</p>', '<p>Play a four-note synth with the face buttons or your X, A, B and Y keys.</p>'][i]
$('#tools').replaceChildren()
if(i===0){let toggle=button('#tools','',()=>{turned=!turned;lighting();refresh()})
let side=button('#tools','',()=>{pane.visible=!pane.visible;dirty=true;refresh()})
function refresh(){toggle.textContent=turned?'Soft white':'Amber lights';side.textContent=pane.visible?'Remove glass':'Replace glass'}refresh()}
if(i===1)['Left ear','Right ear'].forEach((n,j)=>button('#tools',n,()=>stereo(j)))
if(i===2)['X','A','B','Y'].forEach((n,j)=>button('#tools',n,()=>play(j)))
dirty=true}
function exitGear(){gear=-1;panel.hidden=true;document.body.classList.remove('gear');dirty=true}
$('#gearBack').onclick=exitGear
let audioCtx
function tone(f,pan=0){audioCtx??=new AudioContext();if(audioCtx.state==='suspended')audioCtx.resume()
let t=audioCtx.currentTime,g=audioCtx.createGain(),o=audioCtx.createOscillator(),p=audioCtx.createStereoPanner()
o.type='triangle';o.frequency.value=f;p.pan.value=pan;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.11,t+.014);g.gain.exponentialRampToValueAtTime(.0001,t+.73);o.connect(g).connect(p).connect(audioCtx.destination);o.start();o.stop(t+.75)}
function flash(j,part){let b=$('#tools').children[j];b.classList.add('active');part.material.emissive.set(0xf2ac47);dirty=true
clearTimeout(part.timeout);part.timeout=setTimeout(()=>{b.classList.remove('active');part.material.emissive.set(0x000000);dirty=true},310)}
let cups=models[1].children.filter(o=>o.isGroup)
cups.forEach(g=>g.children[1].material=g.children[1].material.clone())
function stereo(j){tone(j?659:523,j?1:-1);flash(j,cups[j].children[1])}
function play(j){tone([261.63,329.63,392,523.25][j]);flash(j,keyModels[(j+2)%4])}
addEventListener('keydown',e=>{let j='xaby'.indexOf(e.key.toLowerCase());if(gear===2&&j>=0&&!e.repeat&&!e.metaKey&&!e.ctrlKey)play(j)})
let navGear=btn('nav','Room',()=>inspect(0),'Explore gear');navGear.innerHTML='<svg viewBox="0 0 24 24"><rect x="5" y="2" width="14" height="20" rx="3"/><circle cx="12" cy="14" r="4"/><path d="M9 6h6"/></svg>Gear'
let more=document.createElement('div');more.id='more';info.append(more)
function paletteNext(){palette=(palette+1)%3;sheet.color.set([0xfffdf6,0xeae6de,0xe9d4b5][palette]);throwMat.color.set([0x9b8369,0x494640,0x765143][palette]);dirty=true}
function lampToggle(){lampOn=!lampOn;lamp.color.set(lampOn?0xffe6ac:metal);lighting()}
function extras(){more.replaceChildren()
if(current===1){button('#more','PC specs',()=>inspect(0));button('#more','Lamp',lampToggle)}
if(current===2)button('#more','Change colors',paletteNext)
if(current===3)button('#more','Headphones',()=>inspect(1))}
let targets=new Map()
function bind(g,n,f){targets.set(g,[n,f])}
bind(pc,'My PC build',()=>inspect(0));bind(pad,'Xbox controller',()=>inspect(2));bind(phones,'HyperX Cloud',()=>inspect(1));bind(quilt,'Change bedding',paletteNext);bind(chair,'Spin chair',()=>spin+=pi*2)
bind(bulb,'Toggle lamp',lampToggle)
for(let g of curtains)bind(g,'Toggle curtains',()=>open=!open)
for(let [m] of screens)bind(m,'Toggle screens',()=>{on=!on;screens.forEach(([o,a])=>o.material=on?a:mats[black]);update()})
bind(bed,'Bed',()=>go(2));bind(peg,'Pegboard',()=>go(3));bind(keys,'Desk',()=>go(1))
keyModels.forEach((k,j)=>bind(k,'Play note',()=>play((j+2)%4)))
cups.forEach((g,j)=>bind(g,j?'Right ear':'Left ear',()=>stereo(j)))
bind(models[0],'Toggle glass',()=>$('#tools').lastChild.click())
function pick(e){ray.setFromCamera({x:e.clientX*2/innerWidth-1,y:1-2*e.clientY/innerHeight},cam)
let hits=ray.intersectObjects(gear>=0?[stand]:scene.children,true)
for(let {object:o} of hits){if(o.material.depthWrite===false)continue
let result;for(;o;o=o.parent){if(!o.visible){result=null;break}result??=targets.get(o)}if(result===null)continue;return result}}
let start,tip=$('#tip')
cv.addEventListener('pointerdown',e=>{start=pts.size===1?e:null;tip.hidden=true})
cv.addEventListener('pointermove',e=>{if(pts.size){if(start&&Math.hypot(e.clientX-start.clientX,e.clientY-start.clientY)>5)start=null;return}
if(e.pointerType!=='mouse')return;let target=pick(e);cv.style.cursor=target?'pointer':'grab';tip.hidden=!target;if(target){tip.textContent=target[0];tip.style.left=Math.min(e.clientX+14,innerWidth-155)+'px';tip.style.top=e.clientY-34+'px'}})
cv.addEventListener('pointerleave',()=>tip.hidden=true)
cv.addEventListener('pointerup',e=>{if(start)pick(e)?.[1]();start=null})

onresize();lighting();update();frame()