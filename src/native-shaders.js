/* WebGL2 compatibility adapter for owner-supplied OTClient GLSL ES shaders.
 * Raw source and texture remain unchanged in the data registry. The preview
 * binds reviewed uniform names explicitly; original client registration is unknown. */
(function(root){
 'use strict';
 const modes=['map_default','map_rainbow','outfit_default','outfit_rainbow'];
 const identity=[1,0,0,0,1,0,0,0,1];
 // GLSL u_Color columns: head/yellow, body/red, legs/green, feet/blue.
 function outfitColorMatrix(ids,palette){
  if(!Array.isArray(ids)||ids.length!==4||typeof palette!=='function')throw Error('Invalid outfit palette');
  return ids.flatMap(id=>{
   const rgb=palette(id);
   if(!Array.isArray(rgb)||rgb.length!==3||!rgb.every(v=>Number.isInteger(v)&&v>=0&&v<=255))throw Error('Invalid outfit RGB');
   return [...rgb.map(v=>v/255),1];
  });
 }
 function translate(source,stage){
  if(!['vertex','fragment'].includes(stage)||typeof source!=='string'||/^\s*#version/m.test(source))throw Error('Unsupported archived shader format');
  const fragment=stage==='fragment';
  let result=source.replace(/\battribute\b/g,'in').replace(/\bvarying\b/g,fragment?'in':'out').replace(/\btexture2D\b/g,'texture');
  if(fragment)result=result.replace(/\bgl_FragColor\b/g,'bbtkFragColor');
  return '#version 300 es\nprecision highp float;\nprecision highp int;\n'+(fragment?'out vec4 bbtkFragColor;\n':'')+result;
 }
 class Renderer{
  constructor(canvas,pack){
   this.canvas=canvas;
   const gl=canvas.getContext('webgl2',{alpha:true,premultipliedAlpha:false,preserveDrawingBuffer:true,antialias:false});
   if(!gl||gl.isContextLost())throw Error('WebGL2 unavailable');
   this.gl=gl;this.programs=new Map();this.buffer=null;this.base=null;this.effect=null;this.input=null;this.disposed=false;
   try{
    for(const mode of modes){
     const pair=pack?.programs?.[mode];if(!pair)throw Error('Missing '+mode);
     this.programs.set(mode,this.link(pair,mode));
    }
    this.buffer=gl.createBuffer();if(!this.buffer)throw Error('Vertex buffer unavailable');
   }catch(error){this.dispose();throw error;}
  }
  link(pair,name){
   const gl=this.gl,program=gl.createProgram(),shaders=[];
   if(!program)throw Error('Shader program unavailable');
   try{
    for(const stage of ['vertex','fragment']){
     const shader=gl.createShader(stage==='vertex'?gl.VERTEX_SHADER:gl.FRAGMENT_SHADER);
     if(!shader)throw Error('Shader unavailable');shaders.push(shader);
     gl.shaderSource(shader,translate(pair[stage].source,stage));gl.compileShader(shader);
     if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(name+' '+stage+': '+gl.getShaderInfoLog(shader));
     gl.attachShader(program,shader);
    }
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(name+': '+gl.getProgramInfoLog(program));
    const attributes={},uniforms={};
    for(const key of ['a_Vertex','a_TexCoord']){attributes[key]=gl.getAttribLocation(program,key);if(attributes[key]<0)throw Error(name+' missing '+key);}
    for(const key of ['u_ProjectionMatrix','u_TransformMatrix','u_TextureMatrix','u_Color','u_Tex0','u_Tex1','u_Offset','u_Center','u_Time'])uniforms[key]=gl.getUniformLocation(program,key);
    for(const key of ['u_ProjectionMatrix','u_TransformMatrix','u_TextureMatrix','u_Tex0'])if(uniforms[key]===null)throw Error(name+' missing '+key);
    if(name.endsWith('_rainbow')&&(uniforms.u_Tex1===null||uniforms.u_Time===null))throw Error(name+' incomplete Rainbow interface');
    return {program,attributes,uniforms};
   }catch(error){gl.deleteProgram(program);throw error;}
   finally{for(const shader of shaders)gl.deleteShader(shader);}
  }
  texture(source,repeat=false){
   const gl=this.gl,w=source.naturalWidth||source.width,h=source.naturalHeight||source.height;
   if(!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||w>1024||h>1024)throw Error('Preview texture bounds');
   const tex=gl.createTexture();if(!tex)throw Error('Texture unavailable');
   try{
    gl.bindTexture(gl.TEXTURE_2D,tex);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,repeat?gl.LINEAR:gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,repeat?gl.LINEAR:gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,repeat?gl.REPEAT:gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,repeat?gl.REPEAT:gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);
    if(gl.getError()!==gl.NO_ERROR)throw Error('Texture upload failed');
    return tex;
   }catch(error){gl.deleteTexture(tex);throw error;}
  }
  setEffect(image){
   if(this.disposed||this.gl.isContextLost())throw Error('Preview unavailable');
   const tex=this.texture(image,true);if(this.effect)this.gl.deleteTexture(this.effect);this.effect=tex;
  }
  setSource(source,kind,w,h){
   if(this.disposed||!['map','outfit'].includes(kind)||!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||w>256||h>256)throw Error('Invalid preview source');
   const packed=kind==='outfit';
   if(source.width!==w*(packed?2:1)||source.height!==h)throw Error('Expected base and adjacent mask atlas');
   const tex=this.texture(source);
   if(this.base)this.gl.deleteTexture(this.base);this.base=tex;this.input={kind,w,h};
  }
  render(mode,time=0,colors=null){
   if(this.disposed||this.gl.isContextLost()||!this.input||!this.base||!Number.isFinite(time))throw Error('Preview unavailable');
   const gl=this.gl,{kind,w,h}=this.input,entry=this.programs.get(mode);
   if(!entry||!mode.startsWith(kind+'_')||mode.endsWith('_rainbow')&&!this.effect)throw Error('Incompatible shader mode');
   const {program,attributes,uniforms:u}=entry,right=kind==='outfit'?.5:1;
   if(this.canvas.width!==w||this.canvas.height!==h){this.canvas.width=w;this.canvas.height=h;}
   gl.viewport(0,0,w,h);gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
   gl.useProgram(program);gl.bindBuffer(gl.ARRAY_BUFFER,this.buffer);
   gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([0,0,0,0,w,0,right,0,0,h,0,1,0,h,0,1,w,0,right,0,w,h,right,1]),gl.DYNAMIC_DRAW);
   gl.enableVertexAttribArray(attributes.a_Vertex);gl.vertexAttribPointer(attributes.a_Vertex,2,gl.FLOAT,false,16,0);
   gl.enableVertexAttribArray(attributes.a_TexCoord);gl.vertexAttribPointer(attributes.a_TexCoord,2,gl.FLOAT,false,16,8);
   gl.uniformMatrix3fv(u.u_TransformMatrix,false,identity);gl.uniformMatrix3fv(u.u_TextureMatrix,false,identity);
   gl.uniformMatrix3fv(u.u_ProjectionMatrix,false,[2/w,0,0,0,-2/h,0,-1,1,1]);
   if(u.u_Color!==null){if(kind==='outfit')gl.uniformMatrix4fv(u.u_Color,false,colors||Array(16).fill(1));else gl.uniform4fv(u.u_Color,colors||[1,1,1,1]);}
   if(u.u_Offset!==null)gl.uniform2f(u.u_Offset,right,0);
   if(u.u_Center!==null)gl.uniform2f(u.u_Center,w/2,h/2);
   if(u.u_Time!==null)gl.uniform1f(u.u_Time,time);
   gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,this.base);gl.uniform1i(u.u_Tex0,0);
   if(u.u_Tex1!==null){gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,this.effect);gl.uniform1i(u.u_Tex1,1);}
   gl.drawArrays(gl.TRIANGLES,0,6);gl.disableVertexAttribArray(attributes.a_Vertex);gl.disableVertexAttribArray(attributes.a_TexCoord);
   gl.activeTexture(gl.TEXTURE0);
   if(gl.getError()!==gl.NO_ERROR)throw Error('Shader render failed');
   return true;
  }
  dispose(){
   if(this.disposed)return;this.disposed=true;
   const gl=this.gl;for(const entry of this.programs.values())gl.deleteProgram(entry.program);this.programs.clear();
   if(this.buffer)gl.deleteBuffer(this.buffer);if(this.base)gl.deleteTexture(this.base);if(this.effect)gl.deleteTexture(this.effect);
   this.buffer=this.base=this.effect=this.input=null;
   this.canvas.width=this.canvas.height=1;
  }
 }
 root.BBTKShaders={modes,translate,Renderer,outfitColorMatrix};
 if(typeof module!=='undefined')module.exports=root.BBTKShaders;
})(typeof globalThis!=='undefined'?globalThis:this);
