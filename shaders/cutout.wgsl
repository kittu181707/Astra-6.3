fn lcCutout(color: vec3f, ink: vec4f, art: vec4f) -> vec3f {
    // Hair cards only. Without discard in the store material, the GPU can
    // reject hidden shelves before running their lighting.
    if (abs(ink.w-15.) < .5 && art.a < .39) { discard; }
    return color;
}
