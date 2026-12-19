import {Mesh,OrthographicCamera,PlaneGeometry,Scene,ShaderMaterial,Vector2,WebGLRenderTarget} from "three";

// Resolve the multisampled workshop once and reuse it inside the crystal.
export function workshopLens(){
  const camera=new OrthographicCamera(-1,1,1,-1,0,2);
  camera.position.z=1;
  const image=new WebGLRenderTarget(1,1,{samples:4});
  const size=new Vector2();
  const resolve=new ShaderMaterial({
    uniforms:{bay:{value:image.texture},bounds:{value:size}},
    vertexShader:`varying vec2 st;
    void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`
    varying vec2 st;
    uniform sampler2D bay;
    uniform vec2 bounds;
    void main(){
      gl_FragColor=texture2D(bay,st);
      #include <colorspace_fragment>
    }`
  });
  const quad=new Mesh(new PlaneGeometry(2,2),resolve);
  const scene=new Scene();
  scene.add(quad);
  return {
    texture:image.texture,
    draw(gl,room,view,viewport){
      const k=Math.min(gl.getPixelRatio(),2280/viewport.width);
      size.set(Math.round(viewport.width*k),Math.round(viewport.height*k));
      image.setSize(size.x,size.y);
      const last=gl.getRenderTarget();
      try{
        gl.setRenderTarget(image);
        gl.render(room,view);
      }finally{gl.setRenderTarget(last);}
      gl.render(scene,camera);
    },
    dispose(){
      quad.geometry.dispose();
      resolve.dispose();
      image.dispose();
    }
  };
}
