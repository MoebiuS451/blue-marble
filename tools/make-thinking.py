# Builds web-version/thinking.html from web-version/index.html: the live web version
# with a test panel for "Claude at work" (storms that build up while Claude works, a
# signal at each tool call, an effect at the answer), each with its variants. The turn
# is simulated in JavaScript (tools/thinking-tail.js) the way the mod would run it.
# Run after tools/make-web.ps1:  python tools/make-thinking.py
import pathlib
import sys

root = pathlib.Path(__file__).resolve().parent.parent
here = pathlib.Path(__file__).resolve().parent
src = (root / 'web-version' / 'index.html').read_text(encoding='utf-8')


def rep(old, new):
    global src
    n = src.count(old)
    if n != 1:
        sys.exit(f'anchor found {n} times: {old[:70]!r}')
    src = src.replace(old, new)


rep('<title>Desktop Blue Marble</title>', '<title>Desktop Blue Marble: Claude at work</title>')
rep('uniform vec4 C[40];', '''uniform vec4 C[40];
uniform vec4 cell[6]; uniform float cellT[6];
uniform vec3 kC, ansC; uniform float tv, tk, av, kAge, knock, ans, burst, work;''')

# Storms of Claude's work, the answer's cyclone and wave: before the clouds are read
rep('    float dk=cloudAt(nd,lat).x;',
    '''    // ---- Claude at work ----
    float flash=0., elve=0., wv=0., wc=0., tow=0., tsh=0.;
    for(int i=0;i<6;i++){ vec4 cl=cell[i]; if(cl.w<0.001) continue;
      float sdc=length(ne-cl.xyz); float life=cl.w;
      float near=exp(-(sdc*sdc)/0.008)*life;
      if(tv<2.5){ float tops=noise(ne*28.+time*0.05+float(i)*5.)*0.65+noise(ne*64.-time*0.07)*0.35;
        float tw=near*smoothstep(0.25,0.6,tops+near*0.35); tow=max(tow,tw);
        vec3 cw=vec3(cl.x*cs+cl.z*sn,cl.y,-cl.x*sn+cl.z*cs); vec3 dv=n-cw; float dl=length(dv);
        tsh=max(tsh, tw*clamp(-dot(dv/max(dl,1e-4),L),0.,1.)*smoothstep(0.01,0.06,dl)); }
      vec3 t1=normalize(cross(cl.xyz,vec3(0.,1.,0.001))), t2=cross(cl.xyz,t1);
      float spread=tv>2.5?0.16:0.1;
      for(int k=0;k<3;k++){ float clk=time*(1.3+0.9*work)+float(k)*0.37+cellT[i]*0.13; float tq=floor(clk), f=clk-tq;
        float fire=h3(vec3(tq,float(k),float(i)+37.))>(tv>2.5?0.15:0.35)?1.:0.;
        vec3 spot=normalize(cl.xyz+(t1*(h3(vec3(tq,float(k),11.+float(i)))-0.5)+t2*(h3(vec3(tq,float(k),23.+float(i)))-0.5))*spread);
        float dq=length(ne-spot); float flick=(f<0.06?1.:0.)+(f>0.1&&f<0.14?0.55:0.)+(f>0.2&&f<0.22?0.3:0.);
        float ragged=smoothstep(0.3,0.75,noise(ne*260.+tq*3.1));
        flash+=(exp(-(dq*dq)/0.00008)*(0.4+1.6*ragged)+exp(-(dq*dq)/0.0008)*0.18)*flick*fire*life; }
      // the answer, last flash: every storm strikes at once
      flash+=near*burst*2.2;
      // a tool call, bolt: the other storms answer faintly
      flash+=(tk<1.5?near*knock*0.5:0.);
    }
    { float sk=length(ne-kC);
      if(tk<1.5){ flash+=(exp(-(sk*sk)/0.0006)*2.4+exp(-(sk*sk)/0.006)*0.6)*knock; }
      else { float r=0.04+kAge*0.75; float e=1.-smoothstep(0.05,0.4,kAge);
        elve=(exp(-((sk-r)*(sk-r))/0.00035)+exp(-(sk*sk)/0.0012)*0.6*knock)*e*(kAge<1.?1.:0.); } }
    if(ans<40.){ float sa=length(ne-ansC);
      if(av<1.5){ float power=smoothstep(0.,3.,ans)*(1.-smoothstep(14.,24.,ans));
        float swirl=power*exp(-(sa*sa)/0.035)*(2.8+ans*0.35); vec3 ax=normalize(vec3(ansC.x*cs2-ansC.z*sn2,ansC.y,ansC.x*sn2+ansC.z*cs2));
        float cw=cos(swirl), sw=sin(swirl); nd=nd*cw+cross(ax,nd)*sw+ax*(dot(ax,nd)*(1.-cw));
        arms=max(arms,power*exp(-(sa*sa)/0.06)*smoothstep(0.015,0.05,sa)); eye*=1.-power*(1.-smoothstep(0.01,0.03,sa)); }
      else if(av>2.5){ float r=0.08+ans*0.6; float env=(1.-smoothstep(1.8,3.6,ans))*smoothstep(0.,0.3,ans);
        wc=exp(-((sa-r)*(sa-r))/0.004)*env; wv=exp(-((sa-r+0.13)*(sa-r+0.13))/0.006)*env; } }
    float dk=cloudAt(nd,lat).x;''')
rep('*eye*clouds,0.,1.);', '*eye*clouds,0.,1.);\n    cover=clamp(max(cover,tow*0.95*clouds)*(1.-0.7*wv)+0.55*wc,0.,1.);')
rep('    col=mix(ground,cloud,cover)+sunCol*glint;',
    '''    col=mix(ground,cloud,cover)+sunCol*glint;
    col*=1.-0.45*tsh*day; col+=cloud*tow*0.3*day+vec3(0.8,0.86,1.)*flash*(0.25+cover)*1.4+vec3(1.,0.22,0.16)*elve*0.9+vec3(0.85,0.92,1.)*wc*0.08;''')
# extra uniforms, set each frame
rep("    if (o.light !== undefined) gl.uniform1f(u('light'), o.light)",
    """    if (o.light !== undefined) gl.uniform1f(u('light'), o.light)
    if (window.CELLS) { gl.uniform4fv(u('cell'), window.CELLS); gl.uniform1fv(u('cellT'), window.CELLT) }
    for (const [k, d] of Object.entries(window.EXTRA || {})) gl.uniform1f(u(k), d)
    for (const [k, d] of Object.entries(window.EXTRA3 || {})) gl.uniform3f(u(k), d[0], d[1], d[2])""")

i0 = src.index('// ---- Live web version')
i1 = src.index('</script>', i0)
src = src[:i0] + (here / 'thinking-tail.js').read_text(encoding='utf-8') + src[i1:]
rep('<canvas id="c"></canvas>', '<canvas id="c"></canvas>\n' + (here / 'thinking-panel.html').read_text(encoding='utf-8'))
i0 = src.index('<a id="cap"')
i1 = src.index('</a>', i0) + 4
src = src[:i0] + src[i1:]
(root / 'web-version' / 'thinking.html').write_text(src, encoding='utf-8', newline='\n')
print('web-version/thinking.html', len(src))
