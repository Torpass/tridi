"""
Sport wheel for a TT motor (Laboratory III).
Rim with 5 split spokes (PLA) + treaded tire (TPU). Units: mm.
Wheel axis = Z. z = 0 is the outer face (spoke side); z = ANCHO is the face toward the motor.
"""
import math
import cadquery as cq

# ---------------- General dimensions (same as the wheel in the design) ----------------
DIAM_EXT = 65.0          # outer diameter with tire
ANCHO = 26.0             # total width

# ---------------- Central bore of the rim: same as the previous wheel in the design ----------------
HUECO_D = 20.0           # 20 mm round bore, open on the outer face
LARGO_EJE = 8.0          # last section of the hub (motor side), closed by the shaft fitting

# ---------------- TT motor shaft: 5.2 mm round and 3.2 mm across the flats ----------------
EJE_D = 5.2
EJE_PLANOS = 3.2
HOLGURA_EJE = 0.0        # raise to 0.1-0.2 if the printed part grips the shaft too tightly

# ---------------- Rim ----------------
R_ASIENTO = 26.0         # radius where the tire sits (52 mm rim)
R_PESTANA = 28.0         # flanges that hold the tire on both sides
PESTANA_T = 1.5
R_BARRIL_INT = 23.0      # inner radius of the barrel (3 mm wall)
R_MAZA = 13.0            # central hub: 3 mm wall ring around the 20 mm bore
MAZA_EXTRA = 2.0         # the hub sticks out toward the motor so it does not rub the gearbox
RAYOS = 5
DISCO_Z0, DISCO_Z1 = 1.0, 5.0   # the spokes sit 1 mm recessed from the outer edge

# ---------------- Tire ----------------
LLANTA_DI = 51.6         # 0.4 mm smaller than the seat: it fits tight once stretched (TPU)
LLANTA_ANCHO = ANCHO - 3.0 - (PESTANA_T + 0.5)   # 21 mm: between the outer flange and the inner chamfer
TACOS = 30               # tread blocks
PROF_LABRADO = 1.2


def agujero_eje(largo, z0):
    d = EJE_D + HOLGURA_EJE
    p = EJE_PLANOS + HOLGURA_EJE
    c = cq.Workplane("XY").workplane(offset=z0).circle(d / 2).extrude(largo)
    caja = cq.Workplane("XY").workplane(offset=z0).rect(p, d + 2).extrude(largo)
    return c.intersect(caja)            # circle cut by two parallel planes ("double D" shaft)


def rin():
    # Barrel with flanges (revolved profile). The inner flange has a 45 degree chamfer
    # so it prints without supports with the spoke face on the bed.
    perfil = [(R_BARRIL_INT, 0), (R_PESTANA, 0), (R_PESTANA, PESTANA_T), (R_ASIENTO, PESTANA_T),
              (R_ASIENTO, ANCHO - 3.0), (R_PESTANA, ANCHO - 1.0), (R_PESTANA, ANCHO), (R_BARRIL_INT, ANCHO)]
    barril = cq.Workplane("XZ").polyline(perfil).close().revolve(360, (0, 0, 0), (0, 1, 0))

    # Spoke disc: 5 large windows + 5 thin slots = 5 "Y" spokes
    disco = (cq.Workplane("XY").workplane(offset=DISCO_Z0).circle(R_BARRIL_INT + 0.5).circle(R_MAZA - 0.5)
             .extrude(DISCO_Z1 - DISCO_Z0))
    paso = 360.0 / RAYOS

    def pt(r, a):
        return (r * math.cos(math.radians(a)), r * math.sin(math.radians(a)))

    def ventana(a0, a1, r0, r1):
        am = (a0 + a1) / 2
        w = (cq.Workplane("XY").moveTo(*pt(r0, a0)).lineTo(*pt(r1, a0))
             .threePointArc(pt(r1, am), pt(r1, a1)).lineTo(*pt(r0, a1))
             .threePointArc(pt(r0, am), pt(r0, a0)).close().extrude(20).translate((0, 0, -5)))
        return w.edges("|Z").fillet(1.8)

    for k in range(RAYOS):
        a = k * paso
        disco = disco.cut(ventana(a + 9, a + paso - 9, 14.8, 21.3))
        # thin slot in the middle of each spoke: splits it into a "Y"
        ranura = (cq.Workplane("XY").center(*pt(18.6, a)).slot2D(5.2, 2.0, angle=a)
                  .extrude(20).translate((0, 0, -5)))
        disco = disco.cut(ranura)

    # Hub: runs through the full width and sticks out toward the motor
    maza = cq.Workplane("XY").workplane(offset=0.5).circle(R_MAZA).extrude(ANCHO - 0.5 + MAZA_EXTRA)
    r = barril.union(disco).union(maza)

    # Sport detail: 5 hexagonal "nuts" on the hub face, between the spokes
    rt = (HUECO_D / 2 + R_MAZA) / 2
    for k in range(RAYOS):
        a = math.radians(k * paso + paso / 2)
        r = r.cut(cq.Workplane("XY").center(rt * math.cos(a), rt * math.sin(a)).polygon(6, 1.8)
                  .extrude(1.0).translate((0, 0, 0.5)))

    # 20 mm central bore (like the previous wheel), open on the outside, with a chamfer at the mouth.
    # It is not a through hole: it reaches the last section of the hub.
    fondo = ANCHO + MAZA_EXTRA - LARGO_EJE          # z = 20
    r = r.cut(cq.Workplane("XY").workplane(offset=-1).circle(HUECO_D / 2).extrude(fondo + 1))
    r = r.cut(cq.Solid.makeCone(HUECO_D / 2 + 0.8, HUECO_D / 2, 0.8, cq.Vector(0, 0, 0.5)))
    # Last section (motor side, z 20 to 28): double D fitting for the TT shaft, 5.2 x 3.2 mm
    r = r.cut(agujero_eje(LARGO_EJE + 2, fondo - 1))
    return r


def llanta():
    z0 = PESTANA_T + 0.5
    ri, re = LLANTA_DI / 2, DIAM_EXT / 2
    # profile with rounded shoulders
    t = (cq.Workplane("XY").workplane(offset=z0).circle(re).circle(ri).extrude(LLANTA_ANCHO))
    t = t.faces(">Z").edges("not %LINE").edges(cq.selectors.RadiusNthSelector(1)).fillet(2.0)
    t = t.faces("<Z").edges("not %LINE").edges(cq.selectors.RadiusNthSelector(1)).fillet(2.0)
    # central groove
    canal = (cq.Workplane("XY").workplane(offset=z0 + LLANTA_ANCHO / 2 - 1.0)
             .circle(re + 1).circle(re - PROF_LABRADO).extrude(2.0))
    t = t.cut(canal)
    # tread blocks: diagonal grooves, alternating on each side of the groove
    paso = 360.0 / TACOS
    largo = LLANTA_ANCHO / 2 - 1.0
    for k in range(TACOS):
        for lado in (0, 1):
            ang = k * paso + (paso / 2 if lado else 0)
            zc = z0 + (largo / 2 if lado == 0 else LLANTA_ANCHO - largo / 2)
            g = (cq.Workplane("XY").box(PROF_LABRADO * 2, 1.4, largo + 0.5)
                 .rotate((0, 0, 0), (1, 0, 0), 18 if lado == 0 else -18)
                 .translate((re, 0, zc)).rotate((0, 0, 0), (0, 0, 1), ang))
            t = t.cut(g)
    return t


if __name__ == "__main__":
    from cadquery import exporters
    import os
    out = os.path.dirname(os.path.abspath(__file__))
    rn, ll = rin(), llanta()
    for name, obj in (("rim", rn), ("tire", ll)):
        bb = obj.val().BoundingBox()
        print(name, round(bb.xlen, 1), round(bb.ylen, 1), round(bb.zlen, 2), "vol", round(obj.val().Volume() / 1000, 2),
              "valid", obj.val().isValid())
    print("rim-tire interference mm3:", round(rn.intersect(ll).val().Volume(), 3) if rn.intersect(ll).vals() else 0)
