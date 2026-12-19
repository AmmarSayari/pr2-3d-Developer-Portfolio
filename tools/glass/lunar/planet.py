from math import pi, sin, cos, radians, atan2, hypot
from mathutils import Matrix, Vector


def build(mesh, box):
    center = (5.45, 22.0, 8.97)
    # Identical angular grids keep the shells concentric between vertices.
    segments, bands = 104, 52
    longitude = radians(45)
    yaw = atan2(-center[0], center[1]+16)
    tilt = 6*pi/bands + atan2(center[2], hypot(center[0], center[1]+16))
    rot = (Matrix.Rotation(yaw, 3, 'Z') @ Matrix.Rotation(tilt, 3, 'X')
           @ Matrix.Rotation(-longitude, 3, 'Z'))
    normals = [(0, 0, -1)]
    for j in range(1, bands):
        lat = pi * (j / bands - .5)
        for i in range(segments):
            lon = 2 * pi * (i / segments - .5)
            normals.append((cos(lat)*sin(lon), -cos(lat)*cos(lon), sin(lat)))
    north = len(normals)
    normals.append((0, 0, 1))
    normals = [(rot @ Vector(n)).normalized() for n in normals]
    faces, uvs = [], []

    def ring(j, i):
        return 1 + (j-1)*segments + i % segments

    for i in range(segments):
        u, w = i / segments, (i+1) / segments
        mid, v = (u+w)*.5, 1 / bands
        faces.append((0, ring(1, i+1), ring(1, i)))
        uvs.extend(((mid, 0), (w, v), (u, v)))
        for j in range(1, bands-1):
            faces.append((ring(j,i), ring(j,i+1), ring(j+1,i+1), ring(j+1,i)))
            lo, hi = j / bands, (j+1) / bands
            uvs.extend(((u, lo), (w, lo), (w, hi), (u, hi)))
        faces.append((ring(bands-1,i), ring(bands-1,i+1), north))
        uvs.extend(((u, 1-v), (w, 1-v), (mid, 1)))

    def shell(name, radius, color, roughness, emission):
        obj = mesh(name, [tuple(n*radius) for n in normals], faces, color,
                   metal=0, rough=roughness, emit=emission, smooth=True)
        obj.location = center
        data = obj.data
        # Keep the antimeridian welded, with separate U values on its two sides.
        seam = {0, north, *(ring(j, 0) for j in range(1, bands))}
        for edge in data.edges:
            if all(k in seam for k in edge.vertices):
                edge.use_seam = True
        layer = data.uv_layers.new(name="UVMap")
        for loop, uv in zip(layer.data, uvs):
            loop.uv = uv
        data.normals_split_custom_set_from_vertices(normals)
        data.update()
        return obj

    surface = shell("EarthSurface", 2.02, "174C82", .60, 0)
    clouds = shell("EarthClouds", 2.033, "EAF5FF", .85, 0)
    atmosphere = shell("EarthAtmosphere", 2.078, "58B9FF", .35, .12)
    return surface, clouds, atmosphere
