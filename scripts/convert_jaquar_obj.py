"""Convert verified Jaquar Wavefront meshes with Blender 4.3+.

Example: blender -b -t 2 -P scripts/convert_jaquar_obj.py -- source.obj output.glb -90
The last argument rotates the source around its vertical (Z) axis in degrees.
"""
import math
import sys
from pathlib import Path

import bpy
from mathutils import Matrix, Vector

source, destination, angle = sys.argv[sys.argv.index("--") + 1:]
bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
bpy.ops.wm.obj_import(filepath=source, forward_axis="NEGATIVE_Y", up_axis="Z")
meshes = [obj for obj in bpy.context.selected_objects if obj.type == "MESH"]
if not meshes:
    raise RuntimeError("No mesh geometry imported")

# The two source archives use centimetres and Z-up. glTF exports in metres and Y-up.
transform = Matrix.Scale(0.01, 4) @ Matrix.Rotation(math.radians(float(angle)), 4, "Z")
for obj in meshes:
    obj.data.transform(transform @ obj.matrix_world)
    obj.matrix_world = Matrix.Identity(4)
bpy.context.view_layer.update()
corners = [Vector(corner) for obj in meshes for corner in obj.bound_box]
minimum = Vector(tuple(min(point[i] for point in corners) for i in range(3)))
maximum = Vector(tuple(max(point[i] for point in corners) for i in range(3)))
center = (minimum + maximum) / 2
offset = Vector((center.x, maximum.y, minimum.z))

chrome = bpy.data.materials.new("Polished chrome")
chrome.use_nodes = True
shader = chrome.node_tree.nodes.get("Principled BSDF")
shader.inputs["Base Color"].default_value = (0.67, 0.69, 0.72, 1)
shader.inputs["Metallic"].default_value = 1
shader.inputs["Roughness"].default_value = 0.18
for obj in meshes:
    obj.data.transform(Matrix.Translation(-offset))
    for material in obj.data.materials:
        if material and material.name.startswith("wire_"):
            obj.data.materials[obj.data.materials.find(material.name)] = chrome
    for uv in tuple(obj.data.uv_layers):
        obj.data.uv_layers.remove(uv)
    if len(obj.data.polygons) > 1500:
        bpy.context.view_layer.objects.active = obj
        modifier = obj.modifiers.new("Web mesh simplification", "DECIMATE")
        modifier.ratio = 0.45
        bpy.ops.object.modifier_apply(modifier=modifier.name)

print("Source bounds in metres:", tuple(maximum - minimum))
bpy.ops.export_scene.gltf(filepath=str(Path(destination).resolve()), export_format="GLB")
