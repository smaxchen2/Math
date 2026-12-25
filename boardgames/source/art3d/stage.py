# Blender helpers: meshes, materials, light, camera, render.
import bpy, numpy as np, math
from mathutils import Vector
def reset(w=800, h=920, samples=64):
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.cycles.samples = samples; s.cycles.use_denoising = True
    s.cycles.max_bounces = 6; s.cycles.transparent_max_bounces = 16; s.cycles.use_adaptive_sampling = True; s.cycles.adaptive_threshold = 0.03; s.render.threads_mode = 'AUTO'
    s.render.resolution_x, s.render.resolution_y, s.render.resolution_percentage = w, h, 100; s.render.film_transparent = True; s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGBA'
    s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Punchy'; s.view_settings.exposure = .30; w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; return s
def lin(h):
    if not isinstance(h, str): return tuple(h) + (1,) * (4 - len(h))
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]; return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c) + (1,)
def mesh(name, v, f, mat=None, smooth=True, sub=0, uv=None, attrs=None):
    m = bpy.data.meshes.new(name); m.from_pydata([tuple(p) for p in np.asarray(v, float)], [], [tuple(int(i) for i in q) for q in f]); 
    if uv is not None:
        l = m.uv_layers.new(name='UV'); l.data.foreach_set('uv', np.asarray(uv, float).ravel())
    for k, a in (attrs or {}).items():
        a = np.asarray(a, float)
        if a.ndim == 1: m.attributes.new(k, 'FLOAT', 'POINT').data.foreach_set('value', a)
        else: m.attributes.new(k, 'FLOAT_COLOR', 'POINT').data.foreach_set('color', np.c_[a, np.ones(len(a))].ravel())
    m.validate(); m.update(); o = bpy.data.objects.new(name, m); bpy.context.collection.objects.link(o)
    if smooth: m.polygons.foreach_set('use_smooth', [True] * len(m.polygons))
    if mat: m.materials.append(mat)
    if sub: d = o.modifiers.new('sub', 'SUBSURF'); d.levels = d.render_levels = sub
    return o
def area(loc, at, size, power, col='#ffffff', sy=None):
    l = bpy.data.lights.new('a', 'AREA'); l.energy = power; l.color = lin(col)[:3]; l.size = size
    if sy: l.shape = 'RECTANGLE'; l.size_y = sy
    o = bpy.data.objects.new('a', l); bpy.context.collection.objects.link(o); o.location = loc; o.rotation_euler = (Vector(at) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); return o
def camera(loc, at, lens=85, dof=None, roll=0):
    c = bpy.data.cameras.new('c'); c.lens = lens; c.sensor_width = c.sensor_height = 36; c.sensor_fit = 'VERTICAL'; o = bpy.data.objects.new('c', c); bpy.context.collection.objects.link(o); o.location = loc
    q = (Vector(at) - Vector(loc)).to_track_quat('-Z', 'Y'); o.rotation_euler = q.to_euler(); 
    if roll: o.rotation_euler.rotate_axis('Z', math.radians(roll))
    if dof: c.dof.use_dof = True; c.dof.focus_distance = dof[0]; c.dof.aperture_fstop = dof[1]
    bpy.context.scene.camera = o; return o
def world(col, s=1.0, glossy=2.6, hot='#fff4e4', low='#2a2320'):
    # flat fill for skin and cloth; metal sees a brighter studio sky with a hot band
    t = bpy.context.scene.world.node_tree; n = t.nodes['Background']; n.inputs[0].default_value = lin(col); n.inputs[1].default_value = s; g = t.nodes.new('ShaderNodeTexCoord'); m = t.nodes.new('ShaderNodeSeparateXYZ'); t.links.new(g.outputs['Generated'], m.inputs[0]); r = t.nodes.new('ShaderNodeValToRGB'); e = r.color_ramp.elements
    for q in ((.30, low), (.46, col), (.56, hot), (.72, col), (.95, '#40506a')): x = e.new(q[0]); x.color = lin(q[1])
    e.remove(e[0]); e.remove(e[-1]); a = t.nodes.new('ShaderNodeMapRange'); a.inputs[1].default_value = -1; t.links.new(m.outputs[2], a.inputs[0]); t.links.new(a.outputs[0], r.inputs[0]); b = t.nodes.new('ShaderNodeBackground'); t.links.new(r.outputs[0], b.inputs[0]); b.inputs[1].default_value = s * glossy; p = t.nodes.new('ShaderNodeLightPath'); x = t.nodes.new('ShaderNodeMixShader'); t.links.new(p.outputs['Is Glossy Ray'], x.inputs[0]); t.links.new(n.outputs[0], x.inputs[1]); t.links.new(b.outputs[0], x.inputs[2]); t.links.new(x.outputs[0], t.nodes['World Output'].inputs[0])
def render(path): bpy.context.scene.render.filepath = path; bpy.ops.render.render(write_still=True)
