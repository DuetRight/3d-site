import json,struct,sys
# keep only the named static models of a GLB (one mesh node each)
def rd(f):
    b=open(f,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+n]); o=20+n
    return j,b[o+8:]
def subset(srcs,out):
    J={'asset':{'version':'2.0','generator':'DuetRight subset'},'scene':0,'scenes':[{'nodes':[]}],'nodes':[],'meshes':[],'accessors':[],'bufferViews':[],'materials':[{'name':'m'}]}; B=bytearray(); ext=set()
    for f,names in srcs:
        j,bin_=rd(f); ext|=set(j.get('extensionsRequired',[]))
        for nd in j['nodes']:
            if nd.get('name') not in names: continue
            names=[x for x in names if x!=nd['name']]
            m=json.loads(json.dumps(j['meshes'][nd['mesh']]))
            for p in m['primitives']:
                p['material']=0
                def cp(i):
                    a=dict(j['accessors'][i]); v=dict(j['bufferViews'][a['bufferView']])
                    while len(B)%4: B.append(0)
                    d=bin_[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']]
                    v['byteOffset']=len(B); v['buffer']=0; B.extend(d); J['bufferViews'].append(v); a['bufferView']=len(J['bufferViews'])-1; J['accessors'].append(a); return len(J['accessors'])-1
                p['attributes']={k:cp(i) for k,i in p['attributes'].items()}; p['indices']=cp(p['indices'])
            J['meshes'].append(m); q={k:v for k,v in nd.items() if k!='children'}; q['mesh']=len(J['meshes'])-1; J['nodes'].append(q); J['scenes'][0]['nodes'].append(len(J['nodes'])-1)
        assert not names,names
    while len(B)%4: B.append(0)
    J['buffers']=[{'byteLength':len(B)}]
    if ext: J['extensionsRequired']=J['extensionsUsed']=sorted(ext)
    s=json.dumps(J,separators=(',',':')).encode(); s+=b' '*(-len(s)%4)
    open(out,'wb').write(struct.pack('<4sII',b'glTF',2,12+8+len(s)+8+len(B))+struct.pack('<I4s',len(s),b'JSON')+s+struct.pack('<I4s',len(B),b'BIN\0')+B)
    print(out,12+16+len(s)+len(B),ext)
if __name__=='__main__':
    A=sys.argv[1]
    subset([(A+'/yard.glb',['g_yard','lm_stairs','yd_lot_a','yd_lot_b','yd_lot_c','yd_lot_d','yd_lot_e']),
     (A+'/common.glb',['sc_tree_a','sc_tree_b','sc_tree_c','sc_lamp','sc_pole','sc_hydrant','sc_car_a','sc_car_b','sc_fir_a','sc_fir_b','sc_fir_c','pp_phone','pp_a','pp_wave','far_ridge_a','far_ridge_b','far_olympics']),
     (A+'/props.glb',['van_duetright','sn_blackberry','sn_apple','sn_donut','ob_bin_compost','ob_bin_recycle','ob_bin_trash','ob_log','ob_log_wide','ob_sawhorse','ob_sawhorse_wide','ob_crates','ob_lumber'])],sys.argv[2])
