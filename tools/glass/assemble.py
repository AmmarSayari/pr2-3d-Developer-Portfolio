"""Assemble reviewed GLBs only. Run in a factory Blender with -- <scene> <batch> <names...>."""
from pathlib import Path
import sys, bpy

scene, batch, *names = sys.argv[sys.argv.index("--")+1:]
assert scene in {"Projects","Experience","Education","Contact"} and batch.isdecimal()
parts, options = names[:9], names[9:]
assert len(set(parts)) == len(parts) == 9
overrides = {}
suffix = ""
while options:
    flag, source_id, *options = options
    assert flag in {"--revisions","--details","--finish"} and source_id.isdecimal()
    suffix = "-" + source_id
    while options and not options[0].startswith("--"):
        label, idx = options.pop(0).split(":")
        assert label.isalpha() and len(idx) == 1 and idx in "123456789"
        if label not in parts:
            assert flag != "--revisions"
            parts.append(label)
        overrides[label] = (source_id, int(idx))
base = Path(__file__).resolve().parents[2]
sources = Path.home() / "Portfolio Symphony" / "jobs"
out = base / "public" / "portals" / (scene.lower()+"-studio.glb")
bpy.ops.wm.read_factory_settings(use_empty=True)
for index, name in enumerate(parts,1):
    source, number=overrides.get(name,(batch,index))
    path = sources / f"REVIEW-{source}-{number}" / "part.glb"
    before=set(bpy.context.scene.objects)
    bpy.ops.import_scene.gltf(filepath=str(path),merge_vertices=False,import_pack_images=True)
    added=set(bpy.context.scene.objects)-before
    meshes=[ob for ob in added if ob.type=="MESH"]
    assert meshes, name
    # Joining into a bare mesh can drop the active color layer. Keep the
    # worker's baked shading; unpainted materials need a neutral multiplier.
    meshes.sort(key=lambda obj: (-len(obj.data.color_attributes), obj.name))
    colors = meshes[0].data.color_attributes
    if len(colors):
        color = colors[0]
        for obj in meshes:
            attrs = obj.data.color_attributes
            if not len(attrs):
                neutral = attrs.new(name=color.name, type=color.data_type, domain=color.domain)
                neutral.data.foreach_set("color", [1.0] * (len(neutral.data) * 4))
            attrs.render_color_index = 0
    for ob in meshes:
        mat=ob.matrix_world.copy()
        ob.parent=None
        ob.matrix_world=mat
    for ob in added-set(meshes):
        bpy.data.objects.remove(ob,do_unlink=True)
    bpy.ops.object.select_all(action='DESELECT')
    for ob in meshes:
        ob.select_set(True)
    bpy.context.view_layer.objects.active=meshes[0]
    if len(meshes)>1:
        bpy.ops.object.join()
    ob=bpy.context.view_layer.objects.active
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    ob.name="Studio_"+name
    print("Studio",name,tuple(round(c,2) for c in ob.bound_box[0]),tuple(round(c,2) for c in ob.bound_box[6]),len(ob.data.polygons),len(ob.material_slots))
bpy.ops.export_scene.gltf(filepath=str(out),export_format='GLB',export_yup=True,export_animations=False,export_vertex_color='ACTIVE')
bpy.context.preferences.filepaths.save_version=0
archive=Path.home()/"Portfolio Design Archive"/"Blender"
bpy.ops.wm.save_as_mainfile(filepath=str(archive/(scene+"-Studio-"+batch+suffix+".blend")))
