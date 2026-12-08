// Polygon surfaces use the same dimensions, pose and projection as the gallery samples.
function createSolidSculpture(index) {
  const faces=[];
  const tau=2*Math.PI;
  const steel=[152,164,176,1], chrome=[208,218,226,1], brass=[176,146,95,1];
  const cloth=[[46,97,97,2],[124,64,52,2],[57,76,107,2]], paper=[229,215,179,3];
  const enamel=[46,139,152,4], walnut=[150,88,48,5], rubber=[48,57,53,6], screen=[103,130,108,4];
  function face(vertices,color){faces.push({vertices,color})}
  function box(x,y,z,w,h,d,color,twist=0){
    const half=[w/2,h/2,d/2],r=Math.min(.055,Math.min(w,h,d)*.22);
    const rotate=([a,b,c])=>[a*Math.cos(twist)+c*Math.sin(twist),b,c*Math.cos(twist)-a*Math.sin(twist)];
    for(let axis=0;axis<3;axis++)for(const sign of [-1,1]){
      const u=(axis+1)%3,v=(axis+2)%3;
      const stops=extent=>[-extent,-extent+r*.45,-extent+r,0,extent-r,extent-r*.45,extent];
      const us=stops(half[u]),vs=stops(half[v]);
      function vertex(i,j){
        const q=[0,0,0];q[axis]=sign*half[axis];q[u]=us[i];q[v]=vs[j];
        const core=q.map((n,k)=>Math.max(-half[k]+r,Math.min(half[k]-r,n)));
        const delta=q.map((n,k)=>n-core[k]),length=Math.hypot(...delta);
        const normal=delta.map(n=>n/length);
        const pos=rotate([x+core[0]+r*normal[0],y+core[1]+r*normal[1],z+core[2]+r*normal[2]]);
        pos.normal=rotate(normal);
        return pos;
      }
      for(let j=0;j<6;j++)for(let i=0;i<6;i++)face([vertex(i,j),vertex(i+1,j),vertex(i+1,j+1),vertex(i,j+1)],color);
    }
  }
  function surface(rows,columns,point,color){
    for(let j=0;j<rows;j++)for(let i=0;i<columns;i++){
      const a=i/columns,b=(i+1)/columns,c=j/rows,d=(j+1)/rows;
      face([point(a,c),point(b,c),point(b,d),point(a,d)],color);
    }
  }
  function lathe(profile,color,x=0,z=0,smooth=false){
    const slopes=profile.slice(1).map(([y,r],i)=>{
      const dy=y-profile[i][0],dr=r-profile[i][1];
      const length=Math.hypot(dy,dr);
      return [dy/length,-dr/length];
    });
    for(let i=1;i<profile.length;i++){
      const [y0,r0]=profile[i-1],[y1,r1]=profile[i];
      surface(1,64,(u,v)=>{
        const cs=Math.cos(tau*u),sn=Math.sin(tau*u),r=r0+(r1-r0)*v;
        const vertex=[x+cs*r,y0+(y1-y0)*v,z+sn*r];
        let [radial,vertical]=slopes[i-1];
        const neighbor=slopes[v===0?i-2:i];
        if(smooth && neighbor && radial*neighbor[0]+vertical*neighbor[1]>.8){
          radial+=neighbor[0];
          vertical+=neighbor[1];
        }
        const length=Math.hypot(radial,vertical);
        vertex.normal=[cs*radial/length,vertical/length,sn*radial/length];
        return vertex;
      },color);
    }
  }
  const darkMetal=[74,77,76,1], foil=[174,143,78,1], felt=[43,53,45,6];
  // Revolve a front-facing profile for hubs, ferrules and inset hardware.
  function dial(x,y,profile,color){
    const first=faces.length;
    lathe(profile,color);
    for(let i=first;i<faces.length;i++)for(const point of faces[i].vertices){
      const [a,b,c]=point, [nx,ny,nz]=point.normal;
      point.splice(0,3,x+a,y-c,b);
      point.normal=[nx,-nz,ny];
    }
  }
  if(index===0){
    // Cross-section runs from the bore out to the bevel on each tooth.
    for(const side of [-1,1]){
      const sections=[[.33,.205],[.35,.229],[.475,.229],[.50,.21],[.53,.135],
        [.55,.12],[.721,.12],[.747,.143],[.761,.169],[.82,.169],[.832,.15]];
      function ring(t,j){
        const [radius,z]=sections[j], a=tau*t;
        const tooth=j<9 ? 0 : .16*Math.min(1,Math.max(0,1.1+2*Math.cos(12*a)));
        return [(radius+tooth)*Math.cos(a),(radius+tooth)*Math.sin(a),side*z];
      }
      for(let j=1;j<sections.length;j++){
        surface(1,288,(u,v)=>ring(u,j-1+v),j===5||j===6?[121,132,142,1]:steel);
      }
    }
    surface(1,288,(u,v)=>{
      const a=tau*u,r=.832+.16*Math.min(1,Math.max(0,1.1+2*Math.cos(12*a)));
      return [r*Math.cos(a),r*Math.sin(a),.30*(v-.5)];
    },steel);
    dial(0,0,[[-.205,.33],[.205,.33]],darkMetal);
  } else if(index===1){
    [-.24,.23,-.10].forEach((twist,i)=>{
      const y=.38*(i-1);
      box(0,y,0,1.55,.26,.98,paper,twist);
      for(const dy of [-.155,.155])box(0,y+dy,0,1.68,.045,1.08,cloth[i],twist);
      box(-.80,y,0,.08,.31,1.07,cloth[i],twist);
      for(const side of [-1,1]){
        // Fine foil tooling is set into both outer covers.
        for(const x of [-.68,.68])box(x,y+side*.178,0,.009,.002,.86,foil,twist);
        for(const z of [-.43,.43])box(0,y+side*.178,z,1.37,.002,.009,foil,twist);
        box(-.713,y+side*.174,0,.025,.012,1.045,cloth[i].map((v,k)=>k<3?v*.66:v),twist);
      }
      for(let j=0;j<9;j++){
        const dy=(j-4)*.027;
        box(.001,y+dy,0,1.551+.005*Math.cos(j),.013,.982+.004*Math.sin(j*1.8),[207+j%3*5,193+j%3*5,161+j%3*5,3],twist);
      }
    });
  } else if(index===2){
    box(0,.31,0,1.25,.9,.44,brass);
    surface(36,16,(u,v)=>{
      const a=Math.PI*v,r=.43+.085*Math.cos(tau*u);
      return [r*Math.cos(a),-.4-r*Math.sin(a),.085*Math.sin(tau*u)];
    },chrome);
    for(const x of [-.43,.43]){
      lathe([[-.405,.085],[-.13,.085]],chrome,x);
      lathe([[-.158,.087],[-.16,.113],[-.14,.125]],darkMetal,x);
    }
    dial(0,.36,[[.22,.183],[.233,.178],[.238,.15],[.229,.139],[.232,.131],[.232,0]],brass);
    box(0,.36,.235,.032,.13,.008,[34,32,27,6]);
    box(.016,.385,.236,.029,.024,.008,[34,32,27,6]);
  } else if(index===3){
    box(0,.79,0,1.78,.085,.57,darkMetal);
    [.51,.87,.68,1.22,1.56].forEach((h,i)=>box((i-2)*.37,.78-h/2,0,.24,h,.48,enamel));
  } else if(index===4){
    const crown=Array.from({length:21},(_,i)=>{
      const a=Math.PI*.80*i/20;
      return [-.72-.23*Math.cos(a),.24*Math.sin(a)];
    });
    const stem=Array.from({length:25},(_,i)=>{
      const t=i/24;
      return [-.31+.70*t,.148+.19*t*t*t+.012*(1-t)**6];
    });
    lathe([...crown,[-.494,.16],[-.478,.24],[-.456,.281],[-.418,.29],
      [-.39,.27],[-.378,.206],[-.353,.198],...stem,[.413,.372],[.441,.414],
      [.468,.43],[.49,.429],[.513,.396],[.537,.382],[.565,.398],[.615,.467],
      [.643,.484],[.67,.49],[.694,.487],[.70,.474],[.711,.474],[.72,.489],
      [.765,.488],[.795,.475],[.805,.45]],walnut,0,0,true);
    lathe([[.802,.45],[.822,.445],[.83,.429],[.83,0]],felt);
  } else {
    box(0,.25,0,.91,1.24,.47,rubber);
    lathe([[-1.06,0],[-1.06,.033],[-.34,.055]],rubber,-.29);
    box(.24,-.42,0,.16,.16,.18,rubber);
    box(0,-.03,.238,.69,.337,.055,[30,35,32,6]);
    box(0,.40,.237,.66,.48,.034,[26,30,28,6]);
    for(const x of [-.365,.365])for(const y of [-.246,.752]){
      dial(x,y,[[.23,.027],[.241,.026],[.243,0]],darkMetal);
      box(x,y,.244,.033,.005,.003,rubber);
    }
    box(0,-.03,.25,.62,.27,.045,screen);
    const lcd=[46,67,55,6];
    for(let i=0;i<4;i++){
      const h=.013*(i+1);
      box(-.245+i*.022,-.061-h/2,.273,.014,h,.003,lcd);
    }
    box(.203,-.096,.273,.093,.029,.003,lcd);
    for(let i=0;i<3;i++)box(-.145,.004+i*.025,.273,.197-i*.038,.008,.003,lcd);
    for(let i=0;i<5;i++)box(0,.23+i*.085,.248,.59,.034,.051,[72,78,72,6]);
    box(-.46,.13,0,.06,.30,.20,rubber);
  }

  const limits=[Infinity,-Infinity];
  for(const face of faces)for(const point of face.vertices){
    limits[0]=Math.min(limits[0],point[1]);
    limits[1]=Math.max(limits[1],point[1]);
  }
  const materialRenderer=createMaterialRenderer(faces,limits);
  if(materialRenderer)return materialRenderer;
  const layer=document.createElement('canvas'),g=layer.getContext('2d');
  return function render(ctx,width,height,ratio,scale,yaw,center,progress){
    if(!progress)return;
    if(layer.width!==Math.round(width*ratio)||layer.height!==Math.round(height*ratio)){
      layer.width=Math.round(width*ratio);layer.height=Math.round(height*ratio);
    }
    g.setTransform(ratio,0,0,ratio,0,0);
    g.clearRect(0,0,width,height);
    const c=Math.cos(yaw),s=Math.sin(yaw);
    const polygons=faces.map(({vertices,color})=>{
      const v=vertices.map(([x,y,z])=>{
        x-=center[0];z-=center[2];
        return [x*c+z*s,y,z*c-x*s];
      });
      const [a,b,d]=v;
      const ab=b.map((k,i)=>k-a[i]),ad=d.map((k,i)=>k-a[i]);
      let nx=ab[1]*ad[2]-ab[2]*ad[1],ny=ab[2]*ad[0]-ab[0]*ad[2],nz=ab[0]*ad[1]-ab[1]*ad[0];
      const length=Math.hypot(nx,ny,nz)||1, side=nz*.98-ny*.2<0?-1:1;
      nx*=side/length;ny*=side/length;nz*=side/length;
      const diffuse=Math.max(0,-.46*nx-.74*ny+.49*nz);
      const gloss=Math.pow(Math.max(0,-.3*nx-.48*ny+.82*nz),18);
      const shade=color.slice(0,3).map(k=>Math.min(255,Math.round(k*(.61+.53*diffuse)+46*gloss)));
      return {v,depth:v.reduce((sum,p)=>sum+p[2]*.98-p[1]*.2,0)/v.length,color:'rgb('+shade.join(',')+')'};
    }).sort((a,b)=>a.depth-b.depth);
    for(const polygon of polygons){
      g.beginPath();
      polygon.v.forEach(([x,y,z],i)=>g[i?'lineTo':'moveTo'](width/2+x*scale,height*.46+(y*.98+z*.2)*scale));
      g.closePath();g.fillStyle=g.strokeStyle=polygon.color;g.fill();g.lineWidth=.45;g.stroke();
    }
    if(progress<1){
      // Growing halftone apertures join into a continuous surface.
      const pitch=Math.max(6,scale*.046);
      g.globalCompositeOperation='destination-in';
      g.beginPath();
      for(let y=pitch/2;y<height+pitch;y+=pitch)for(let x=pitch/2;x<width+pitch;x+=pitch){
        const row=(height*.46+limits[1]*scale-y)/((limits[1]-limits[0])*scale);
        const radius=pitch*.73*Math.max(0,Math.min(1,(progress*1.20-row)/.20));
        g.moveTo(x+radius,y);g.arc(x,y,radius,0,tau);
      }
      g.fill();g.globalCompositeOperation='source-over';
    }
    ctx.drawImage(layer,0,0,width,height);
  };
}

// Shade the stationary material coordinates against rotating studio reflections.
function createMaterialRenderer(faces,limits){
  const layer=document.createElement('canvas');
  const gl=layer.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:true});
  if(!gl)return null;
  function shader(type,source){
    const result=gl.createShader(type);
    gl.shaderSource(result,source);gl.compileShader(result);
    return result;
  }
  const program=gl.createProgram();
  gl.attachShader(program,shader(gl.VERTEX_SHADER,`
    attribute vec3 position,normal,albedo;
    attribute float material;
    uniform vec3 center;
    uniform vec2 viewport;
    uniform float yaw,scale;
    uniform bool shadowPass;
    varying vec3 world,shadowCoord,localNormal;
    varying vec3 p,n,color;
    varying float m;
    vec3 rotateY(vec3 v){float c=cos(yaw),s=sin(yaw);return vec3(c*v.x+s*v.z,v.y,c*v.z-s*v.x);}
    void main(){
      p=position;n=rotateY(normal);color=albedo;m=material;
      vec3 v=rotateY(position-center);
      world=v;localNormal=normal;
      vec3 lightDir=normalize(vec3(-.62,-.91,.68));
      vec3 right=normalize(cross(lightDir,vec3(0.,1.,0.)));
      vec3 up=cross(right,lightDir);
      vec3 lightView=vec3(dot(v,right),dot(v,up),-dot(v,lightDir))*.68;
      shadowCoord=lightView*.5+.5;
      if(shadowPass){gl_Position=vec4(lightView,1.);return;}
      gl_Position=vec4(2.*scale*v.x/viewport.x,.08-2.*scale*(.98*v.y+.2*v.z)/viewport.y,
        -(.98*v.z-.2*v.y)*.45,1.);
    }`));
  gl.attachShader(program,shader(gl.FRAGMENT_SHADER,`
    precision highp float;
    varying vec3 p,n,color;
    varying float m;
    uniform float progress;
    uniform bool shadowPass;
    uniform sampler2D shadowMap;
    varying vec3 world,shadowCoord,localNormal;
    uniform vec2 limits;
    float hash(vec3 v){v=fract(v*.1031);v+=dot(v,v.yxz+33.33);return fract((v.x+v.y)*v.z);}
    float visibility(float bias){
      float sum=0.;
      for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){
        vec2 stored=texture2D(shadowMap,shadowCoord.xy+vec2(float(x),float(y))*1.55/512.).rg;
        sum+=step(shadowCoord.z-bias,stored.r+stored.g/255.);
      }
      return sum/9.;
    }
    float softbox(vec3 ray,vec3 direction,vec2 size,float softness){
      vec3 axis=normalize(direction), side=normalize(cross(vec3(0.,1.,0.),axis));
      vec2 uv=vec2(dot(ray,side),dot(ray,cross(axis,side)))/max(.05,dot(ray,axis));
      vec2 d=abs(uv)-size;
      return (1.-smoothstep(-softness,softness,max(d.x,d.y)))*step(.0,dot(ray,axis));
    }
    void main(){
      float frontier=(limits.y-p.y)/(limits.y-limits.x)+.024*sin(8.*p.x+3.*p.z)*sin(6.*p.z-p.y);
      float band=clamp((progress*1.26-frontier+.03)/.26,0.,1.);
      if(progress<1. && band<=hash(floor(p*230.))*.998)discard;
      if(shadowPass){
        float z=gl_FragCoord.z*255.;
        gl_FragColor=vec4(floor(z)/255.,fract(z),0.,1.);
        return;
      }
      vec3 eye=normalize(vec3(0.,-.2,.98)), N=normalize(n);
      if(dot(N,eye)<0.)N=-N;
      vec3 keyDir=normalize(vec3(-.62,-.91,.68));
      float key=max(0.,dot(N,keyDir));
      float lit=visibility(.0015+.0025*(1.-key));
      float grain=hash(floor(p*350.))-.5;
      float rough=.29,metal=0.,finish=1.;
      if(m<1.5){
        metal=1.; rough=.24;
        float cut=mix(p.y,length(p.xy),smoothstep(.64,.85,abs(localNormal.z)));
        finish=.965+.021*sin(cut*450.+.4*sin(p.x*20.))+.048*grain;
      }else if(m<2.5){
        rough=.80;
        finish=.95+.042*sin(240.*p.x)*sin(285.*(p.z+p.y))+.09*grain;
      }else if(m<3.5){
        rough=.89;
        finish=.95+.055*sin(410.*p.y+1.4*sin(3.*p.x+5.*p.z))+.025*grain;
      }else if(m<4.5){
        rough=.22;
      }else if(m<5.5){
        rough=.37;
        float rings=length(p.xz+vec2(.51,.17)+.018*sin(p.y*7.));
        float grainLine=sin(89.*rings+1.3*sin(13.*p.y+3.*p.x));
        finish=.87+.10*grainLine+.045*sin(6.*grainLine+p.y*29.)+.045*grain;
      }else{
        rough=.76;finish=.95+.22*grain;
      }
      vec3 base=pow(color,vec3(2.2))*finish;
      vec3 ray=normalize(reflect(-eye,N)-world*.21);
      float broad=softbox(ray,vec3(-.72,-.66,.82),vec2(.62,.89),rough*.85);
      float strip=softbox(ray,vec3(.86,-.16,.52),vec2(.13,.87),rough*.75);
      float ceiling=softbox(ray,vec3(.13,-.94,-.24),vec2(.89,.39),rough);
      vec3 studio=vec3(.12,.145,.17)+vec3(2.9,2.65,2.31)*broad+
        vec3(1.64,1.96,2.30)*strip+vec3(1.66)*ceiling;
      studio+=vec3(.32,.19,.09)*smoothstep(.2,.88,ray.y);
      float facing=max(0.,dot(eye,N));
      vec3 f0=mix(vec3(.045),base,metal);
      vec3 fresnel=f0+(1.-f0)*pow(1.-facing,5.);
      vec3 diffuse=base*(1.-metal)*(.29+.15*max(0.,-N.y)+1.17*key*lit);
      vec3 light=diffuse+studio*fresnel*(1.-.68*rough)*(.69+.31*lit);
      light=light*(1.+light*.19)/(1.+light*.72);
      gl_FragColor=vec4(pow(max(light,vec3(0.)),vec3(1./2.2)),1.);
    }`));
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))return null;
  const data=[];
  for(const {vertices,color} of faces){
    for(const indices of [[0,1,2],[0,2,3]]){
      const [a,b,c]=indices.map(i=>vertices[i]);
      const u=b.map((k,i)=>k-a[i]),v=c.map((k,i)=>k-a[i]);
      const normal=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
      const length=Math.hypot(...normal);
      if(length<1e-9)continue;
      for(const point of [a,b,c])data.push(...point,...(point.normal || normal.map(k=>k/length)),...color.slice(0,3).map(k=>k/255),color[3]);
    }
  }
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);
  for(const [name,size,offset] of [['position',3,0],['normal',3,3],['albedo',3,6],['material',1,9]]){
    const loc=gl.getAttribLocation(program,name);
    gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,size,gl.FLOAT,false,40,offset*4);
  }
  const uniforms=Object.fromEntries(['center','viewport','yaw','scale','progress','limits','shadowPass','shadowMap'].map(name=>[name,gl.getUniformLocation(program,name)]));
  gl.enable(gl.DEPTH_TEST);
  const shadow=gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D,shadow);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,512,512,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
  const buffer=gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER,buffer);
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,shadow,0);
  const depth=gl.createRenderbuffer();
  gl.bindRenderbuffer(gl.RENDERBUFFER,depth);
  gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,512,512);
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth);
  if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)return null;
  const vertexCount=data.length/10;
  gl.disable(gl.DITHER);
  return (ctx,w,h,ratio,scale,yaw,center,progress)=>{
    if(!progress)return;
    if(layer.width!==Math.round(w*ratio)||layer.height!==Math.round(h*ratio)){
      layer.width=Math.round(w*ratio);layer.height=Math.round(h*ratio);
    }

    gl.uniform3fv(uniforms.center,center);gl.uniform2f(uniforms.viewport,w,h);
    gl.uniform1f(uniforms.yaw,yaw);gl.uniform1f(uniforms.scale,scale);
    gl.uniform2fv(uniforms.limits,limits);gl.uniform1f(uniforms.progress,progress);
    gl.bindTexture(gl.TEXTURE_2D,null);
    gl.bindFramebuffer(gl.FRAMEBUFFER,buffer);
    gl.viewport(0,0,512,512);
    gl.clearColor(1,1,1,1);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.uniform1i(uniforms.shadowPass,1);
    gl.drawArrays(gl.TRIANGLES,0,vertexCount);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    gl.viewport(0,0,layer.width,layer.height);
    gl.clearColor(0,0,0,0);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.uniform1i(uniforms.shadowPass,0);
    gl.bindTexture(gl.TEXTURE_2D,shadow);
    gl.drawArrays(gl.TRIANGLES,0,vertexCount);
    ctx.drawImage(layer,0,0,w,h);
  };
}
