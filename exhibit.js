/* One picture per scene. Adjacent stills share a WebP texture so they load together.
   Fixed source rectangles keep an image independent of the container's shape. */
'use strict'
const PFExhibit = (()=>{
 const cover=['harbour','pier','tin','clinical','launch','legacy']
 function source(group,index){
  if(group==='wide')return [cover[index],0,1,1]
  if(group==='campus')return ['campus'+Math.floor(index/16),index%16,4,4]
  if(group==='agenda'||group==='outcome')return [group+Math.floor(index/12),index%12,3,4]
  return [group,index,3,4]
 }
 function frame(group,index,cls=''){
  if(!Number.isInteger(index))return ''
  const [asset,j,cols,rows]=source(group,index)
  const h=1024/rows,w=1536/cols,trim=cols===1?0:6
  const pos=[w*(j%cols)+trim,h*Math.floor(j/cols)+trim,w-trim*2,h-trim*2]
  return '<span class="picture '+cls+'" data-art="'+group+'-'+index+'" aria-hidden="true">'+(cols===1?
   '<img alt="" src="assets/'+asset+'.webp?v=1.4">':
   '<svg viewBox="'+pos.join(' ')+'" width="100%" height="100%" preserveAspectRatio="xMidYMid slice"><image width="1536" height="1024" href="assets/'+asset+'.webp?v=1.4"/></svg>')+'</span>'
 }
 const counts={wide:6,beats:12,agenda:36,outcome:72,campus:80,end:12}
 return {source,frame,counts}
})()
if(typeof module!=='undefined')module.exports=PFExhibit
