# The large brand mark (public/mark.svg, and the 180/192/512 PNGs rendered from it): the favicon's
# composition on a 64 grid, with the human fingertip engraved in hatch lines and the machine finger as two
# jointed phalanges. Run: python3 scripts/mark-art.py
INK="#121417"; PAPER="#F3F2EE"; GREY="#A3A7AD"; RED="#D2381A"
# finger axis (doubled from the 32-grid favicon: M-4 10.6C1.6 10.6 5.2 12.3 8.4 15, width 8.2)
ax=lambda dy: f"M-10 {21.2+dy:.2f}C3.2 {21.2+dy:.2f} 10.4 {24.6+dy:.2f} 16.8 {30+dy:.2f}"
hx=lambda dy: ax(dy)+"l9.6 8.1"
W=16.4
out=[f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">',
f'<rect width="64" height="64" fill="{PAPER}"/>',
'<defs><mask id="f" maskUnits="userSpaceOnUse" x="-12" y="0" width="80" height="64">',
f'<path d="{ax(0)}" fill="none" stroke="#fff" stroke-width="{W-1.6}" stroke-linecap="round"/>',
'</mask></defs>',
f'<path d="{ax(0)}" fill="none" stroke="{INK}" stroke-width="{W}" stroke-linecap="round"/>',
f'<path d="{ax(0)}" fill="none" stroke="{PAPER}" stroke-width="{W-2.4}" stroke-linecap="round"/>',
'<g mask="url(#f)" fill="none" stroke="'+INK+'" stroke-linecap="round">']
# hatch along the finger: thin in the light (top), heavy in the shadow (bottom)
n=11
for i in range(n):
    t=i/(n-1)
    dy=-7.2+t*15.2
    w=0.28+0.95*t**1.6
    out.append(f'<path d="{hx(dy)}" stroke-width="{w:.2f}"/>')
out.append('</g>')
# the machine finger, as the X-ray shows it: two jointed phalanges, pins, a bevel
y0,y1=25.5,38.5
out.append(f'<g fill="{PAPER}" stroke="{INK}" stroke-width="1.6"><path d="M41.6 {y0}h8.8v13h-8.8z"/><path d="M55.6 {y0}H70v13H55.6z"/></g>')
out.append(f'<g stroke="{GREY}" stroke-width="0.6"><path d="M43.4 27.6h5.2M57.4 27.6H66"/></g>')
out.append(f'<path d="M50.4 32h5.2" stroke="{INK}" stroke-width="1.6"/>')
out.append(f'<circle cx="53" cy="32" r="2.3" fill="{INK}"/><circle cx="53" cy="32" r="0.85" fill="{PAPER}"/>')
# the signal
out.append(f'<circle cx="32.4" cy="32" r="4.4" fill="{RED}"/>')
out.append('</svg>')
open(__import__("pathlib").Path(__file__).parent.parent/"public/mark.svg","w").write("\n".join(out))
