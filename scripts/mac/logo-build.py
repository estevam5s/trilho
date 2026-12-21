import math
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
D='logo/'
f=TTFont('fonts/package/files/inter-tight-latin-700-normal.woff2')
gs=f.getGlyphSet(); cmap=f.getBestCmap(); upm=f['head'].unitsPerEm
def word(text,size,track=-0.035):
    pen=SVGPathPen(gs); x=0; scale=size/upm
    for ch in text:
        g=cmap[ord(ch)]
        tp=TransformPen(pen,(scale,0,0,-scale,x,0))
        gs[g].draw(tp); x+=gs[g].width*scale+track*size
    return pen.getCommands(), x-track*size
t=math.tan(math.radians(15))
def para(x0,yb,w,h):
    o=t*h; return f"M{x0:.1f} {yb:.1f}H{x0+w:.1f}L{x0+w+o:.1f} {yb-h:.1f}H{x0+o:.1f}Z"
# A: tres faixas inclinadas que sobem (contas somando)
A=''.join(para(x,224,44,h) for x,h in [(14,96),(80,144),(146,192)])
# B: "t" feito de duas faixas: haste inclinada + travessa
B=para(86,232,50,208)+f"M60 96H200L193 122H53Z"
# C: tres faixas finas que viram uma so (varias contas, um painel)
C=para(20,224,26,192)+para(62,224,26,192)+para(104,224,26,192)+para(146,224,62,192)
def sym(path,fill='#061B31',bg=None):
    b=f'<rect width="256" height="256" rx="56" fill="{bg}"/>' if bg else ''
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256">{b}<path fill="{fill}" d="{path}"/></svg>'
wp,ww=word('trilho',200)
for n,p in [('a',A),('b',B),('c',C)]:
    open(D+f'concept-{n}.svg','w').write(sym(p))
    # lockup: simbolo 256 + gap + wordmark baseline em 214
    W=256+56+ww
    open(D+f'lockup-{n}.svg','w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W:.0f} 256"><path fill="#061B31" d="{p}"/><g transform="translate(312 210)"><path fill="#061B31" d="{wp}"/></g></svg>')
open(D+'wordmark.svg','w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 -160 {ww+8:.0f} 210"><path fill="#061B31" d="{wp}"/></svg>')
print('ok',ww)
# ---- final (conceito A, cor) ----
bars=[(14,96),(80,144),(146,192)]
cols=['#9DA8FF','#7A64FF','#533AFD']
def colored(cs,dx=0,dy=0):
    return ''.join(f'<path fill="{c}" d="{para(x+dx,224+dy,44,h)}"/>' for (x,h),c in zip(bars,cs))
open(D+'trilho-simbolo.svg','w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256">{colored(cols)}</svg>')
open(D+'trilho-icone.svg','w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256"><rect width="256" height="256" rx="56" fill="#533AFD"/><g transform="translate(40 40) scale(.6875)">{colored(["#C9CEFF","#E6E8FF","#FFFFFF"])}</g></svg>')
W=256+56+ww
for name,wc,cs in [('trilho-logo',"#061B31",cols),('trilho-logo-escuro',"#FFFFFF",['#B7BFFF','#9483FF','#7A64FF'])]:
    open(D+name+'.svg','w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W:.0f} 256">{colored(cs)}<g transform="translate(312 210)"><path fill="{wc}" d="{wp}"/></g></svg>')
open(D+'trilho-mono.svg','w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W:.0f} 256"><path fill="currentColor" d="{A}"/><g transform="translate(312 210)"><path fill="currentColor" d="{wp}"/></g></svg>')
