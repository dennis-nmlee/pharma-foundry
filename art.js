'use strict'
// Original 24-unit line icons. Each button provides its own accessible label.
const symbols = {
 home:'M3 10 12 3 21 10V21H15V14H9V21H3Z',
 pipeline:'M4 5h9v4H4z M9 13h11v4H9z M4 2v20 M16 7h4 M4 15h2',
 discovery:'M9 2h6 M10 2v7L3 19q-1 3 3 3h12q4 0 3-3L14 9V2 M7 14q2-2 5 0t5 0 M10 18h.1 M14 17h.1',
 tech:'M12 8 5 12v6 M12 8l7 4v6 M12 8v10 M9 5l3-3 3 3-3 3z M2 18h6v4H2z M10 18h4v4h-4z M17 18h5v4h-5z',
 operations:'M3 21V10l6 3V9l6 4 1-10h4l1 18z M7 17h1 M12 17h1 M17 17h1',
 deals:'M2 6l4-2 5 2 4-2 7 3v8l-3 1 M11 6 7 11q1 3 4 1l2-2 7 6q-1 3-3 2-1 3-4 2-2 3-5 0l-6-5z M17 18l-3-3 M13 20l-2-2',
 board:'M3 3v18h18 M7 17v-5 M12 17V9 M17 17V5 M7 8l5-4 4 1 4-3',
 collection:'M7 3h10v7a5 5 0 0 1-10 0z M7 5H3q0 6 5 6 M17 5h4q0 6-5 6 M12 15v5 M7 21h10',
 teams:'M14 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0 M3 21v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2 M17 4a4 4 0 0 1 0 8 M19 14q3 1 3 6',
 cash:'M2 7v12q0 2 3 2h14q2 0 2-2V9q0-2-2-2H2q0-2 3-2l12-3v5 M21 12h-5q-3 0-3 2.5t3 2.5h5 M16 14.5h.1',
 reach:'M12 21 4 13C-2 6 6 0 12 6c6-6 14 0 8 7z M3 12h5l2-3 3 7 2-4h6',
 score:'M12 2l3 6.3 7 1-5 5 1.2 7-6.2-3.5-6.2 3.5 1.2-7-5-5 7-1Z',
 date:'M3 6q0-2 2-2h14q2 0 2 2v13q0 2-2 2H5q-2 0-2-2Z M8 2v5 M16 2v5 M3 10h18 M8 14h1 M13 14h1 M8 17h1',
 sound:'M3 9h4l5-5v16l-5-5H3z M16 8q4 4 0 8 M19 4q7 8 0 16',
 mute:'M3 9h4l5-5v16l-5-5H3z M16 9l6 6 M16 15l6-6',
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0 M9 9a3 3 0 1 1 5 2q-2 1-2 3 M12 17h.1',
 settings:'M10 2h4l.6 2.6 2 .9 2.5-1.3 2.2 3.4-1.9 2.1v4.6l1.9 2.1-2.2 3.4-2.5-1.3-2 .9L14 22h-4l-.6-2.6-2-.9-2.5 1.3-2.2-3.4 1.9-2.1V9.7L2.7 7.6l2.2-3.4 2.5 1.3 2-.9z M15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0',
 right:'M9 5l7 7-7 7', left:'M15 5l-7 7 7 7', down:'M5 9l7 7 7-7',
 arrow:'M4 12h16 M13 5l7 7-7 7', plus:'M5 12h14 M12 5v14',
 close:'M5 5l14 14 M19 5 5 19',check:'M4 12l5 5L20 6',
 play:'M4 5l9 7-9 7z M14 5l8 7-8 7',
 events:'M5 10a7 7 0 0 1 14 0q0 5 3 7H2q3-2 3-7 M10 21h4 M12 2v1',
 modes:'M5 22V3 M5 4q3-3 8-1t7 0v11q-3 2-7 0t-8 1',
 time:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0 M12 6v6l4 2',
 lock:'M5 11h14v10H5z M8 11V7a4 4 0 0 1 8 0v4 M12 15v2',
 more:'M4 11h2v2H4z M11 11h2v2h-2z M18 11h2v2h-2z',
 lab:'M4 21V7l8-4 8 4v14 M2 21h20 M10 21v-5h4v5 M8 9h2 M14 9h2 M8 12h2 M14 12h2',
 report:'M5 2h10l4 4v16H5z M14 2v5h5 M9 11h6 M9 15h6 M9 18h3',
 spark:'M12 3q0 9 9 9-9 0-9 9 0-9-9-9 9 0 9-9z M19 2v5 M16.5 4.5h5'
}
function icon(name,size=21) {
 return `<svg class="i i-${name}" aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.9"><path d="${symbols[name]||symbols.spark}"/></svg>`
}
// A fictional glass sculpture for each research family. Shared gradients keep cards compact.
const sculpture=[
 [[19,60,11,0],[44,37,16,1],[78,22,10,0],[68,72,18,0],[91,54,7,1],[33,86,8,1],[10,24,6,1]],
 [[18,38,12,0],[51,21,13,1],[82,45,13,0],[46,60,19,0],[20,84,8,1],[79,87,9,1],[9,12,6,1]],
 [[21,27,14,1],[53,46,19,0],[85,20,10,1],[84,65,13,0],[50,85,11,1],[13,69,9,0],[59,10,6,0]]
]
function molecule(area=0) {
 const n=sculpture[area]||sculpture[0], colors=[['#4ffff1','#00bbbd','#00638c'],['#ccaeff','#9561fa','#4634b0'],['#ffce84','#ff8954','#c93a3f']][area]||['#4ffff1','#00bbbd','#00638c']
 const edges=[[[0,1],[1,2],[1,3],[3,4],[0,5],[3,5],[6,1]],[[0,1],[1,2],[0,3],[3,4],[2,3],[3,5],[6,0]],[[0,1],[1,2],[1,3],[3,4],[1,4],[1,5],[6,1]]][area]||[]
 const sphere=([x,y,r,white])=>`<g><circle cx="${x}" cy="${y}" r="${r}" fill="url(#g${white?3:area})"/><ellipse cx="${x-r*.28}" cy="${y-r*.48}" rx="${r*.34}" ry="${r*.17}" transform="rotate(-31 ${x-r*.28} ${y-r*.48})" fill="#fff" opacity=".8"/></g>`
 return `<svg class="mol" viewBox="-4 -3 110 110" aria-hidden="true">
 <ellipse cx="52" cy="95" rx="34" ry="3" fill="${colors[2]}" opacity=".15" style="filter:blur(3px)"/>
 <g class="bob">${edges.map(([a,b])=>[7,4,1.4].map((w,i)=>`<path d="M${n[a][0]} ${n[a][1]-i} L${n[b][0]} ${n[b][1]-i}" stroke="${[colors[2],colors[1],'#fff'][i]}" stroke-opacity=".76" stroke-width="${w}"/>`).join('')).join('')}${n.map(sphere).join('')}</g></svg>`
}
const gradients=`<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${[['#96fff1','#02cfc5','#006181','#20d7ce'],['#f1dcff','#af7bff','#5334b3','#a797ff'],['#ffedab','#ff9e49','#da4435','#ffa361'],['#fff','#fff','#87accc','#d9faff']].map((c,i)=>`<radialGradient id="g${i}" cx=".36" cy=".25" r=".79"><stop stop-color="${c[0]}"/><stop offset=".4" stop-color="${c[1]}"/><stop offset=".87" stop-color="${c[2]}"/><stop offset="1" stop-color="${c[3]}"/></radialGradient>`).join('')}</defs></svg>`
