function lerp(a, b, t) {
    return a + (b - a) * t;
}

function toRadians(degrees) {
    return degrees / 180 * Math.PI;
}

function toDegrees(radians) {
    return radians / Math.PI * 180;
}