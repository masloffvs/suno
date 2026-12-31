import { colors, type DitherSettings } from "./dither";
// The canvas is one texel per printed square. CSS scales it with nearest-neighbour sampling.
const vertex = `#version 300 es
out vec2 uv;
void main(){
 vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
 uv=vec2(p.x,1.-p.y);
 gl_Position=vec4(p*2.-1.,0.,1.);
}`;
const fragment = `#version 300 es
precision highp float;
uniform sampler2D photo;
in vec2 uv;
out vec4 color;
const float bayer[16]=float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);
uniform vec3 ink[6]; uniform vec3 params; uniform int pattern;
void main(){
 ivec2 cell=ivec2(gl_FragCoord.xy)%4;
 float threshold=(bayer[cell.x+cell.y*4]+.5)/16.;
 if(pattern==1) threshold=((cell.x+cell.y)%2==0)?.25:.75; if(pattern==2) threshold=cell.y%2==0?.25:.75; vec4 pixel=texture(photo,uv);
 float luma=dot(pixel.rgb,vec3(.2126,.7152,.0722));
 float tone=clamp(params.x*(luma-.5)+.5+params.y,0.,1.);
 int level=int(clamp(floor(tone*5.+(threshold-.5)*params.z+.5),0.,5.));
 color=vec4(ink[level]*pixel.a,pixel.a);
}`;

export function goldRenderer(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: false });
  if (!gl) return null;
  const program = gl.createProgram()!;
  function attach(type: number, source: string) {
    const shader = gl!.createShader(type)!;
    gl!.shaderSource(shader, source);
    gl!.compileShader(shader);
    gl!.attachShader(program, shader);
    gl!.deleteShader(shader);
  }
  attach(gl.VERTEX_SHADER, vertex);
  attach(gl.FRAGMENT_SHADER, fragment);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }
  gl.useProgram(program);
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  return {
    draw(source: HTMLCanvasElement, settings: DitherSettings) {
      gl.uniform3fv(
        gl.getUniformLocation(program, "ink[0]"),
        colors(settings.palette)
          .flat()
          .map((x) => x / 255),
      );
      gl.uniform3f(
        gl.getUniformLocation(program, "params"),
        settings.contrast / 100,
        settings.brightness / 100,
        settings.strength / 100,
      );
      gl.uniform1i(gl.getUniformLocation(program, "pattern"), settings.pattern);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        source,
      );
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose() {
      gl.deleteTexture(texture);
      gl.deleteProgram(program);
    },
  };
}
