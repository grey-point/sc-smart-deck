// One deterministic numeric glyph compositor for editable Studio and plugin output.
// Native deployed 55px assets retain their original integer raster path.
// No font substitution: scale the exact original alpha masks.
function compositeScaledMetric(pixels, text, glyphs, advance, size, y, tint, decode){
 const scale=size/55, chars=[...text], advances=chars.map(ch=>ch==='.'?14:advance);
 const width=advances.reduce((s,n)=>s+n,0)*scale;
 if(chars.some(ch=>!glyphs[ch]))return false;
 const rgb=[1,3,5].map(i=>parseInt(tint.slice(i,i+2),16));
 let cursor=(288-width)/2;
 const top=y-size/2;
 for(let i=0;i<chars.length;i++){
  const glyph=glyphs[chars[i]],w=glyph.w,h=55,mask=decode(glyph.alpha);
  const left=cursor+(advances[i]-w)*scale/2;
  cursor+=advances[i]*scale;
  const read=(x,y)=>x<0||x>=w||y<0||y>=h?0:mask[y*w+x];
  for(let py=Math.max(0,Math.floor(top));py<Math.min(288,Math.ceil(top+h*scale));py++){
   for(let px=Math.max(0,Math.floor(left));px<Math.min(288,Math.ceil(left+w*scale));px++){
    const sx=(px+.5-left)/scale-.5,sy=(py+.5-top)/scale-.5;
    const x0=Math.floor(sx),y0=Math.floor(sy),dx=sx-x0,dy=sy-y0;
    const a=Math.round((1-dy)*((1-dx)*read(x0,y0)+dx*read(x0+1,y0))+dy*((1-dx)*read(x0,y0+1)+dx*read(x0+1,y0+1)));
    if(!a)continue;
    const n=(py*288+px)*4;
    for(let c=0;c<3;c++)pixels[n+c]=Math.round((pixels[n+c]*(255-a)+rgb[c]*a)/255);
    pixels[n+3]=255;
   }
  }
 }
 return true;
}
