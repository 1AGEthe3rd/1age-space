import unittest
from shapely.geometry import box
from shapely.ops import unary_union
from hq2_connection_integration import empty,add_clipped,walk_union,seam_audit
def rect(l,t,r,b):return [[[l,t],[r,t],[r,b],[l,b],[l,t]]]
class Integration(unittest.TestCase):
    def test_no_artificial_bridge(self):
        w,e,c=box(0,0,2,2),box(8,0,10,2),box(2,0,7,2)
        a=seam_audit(c,w,e,unary_union([w,e,c]))
        self.assertEqual(a["eastSeamDistanceMeters"],1)
        self.assertFalse(a["touchesBothDistricts"])
        c=box(2,0,8,2)
        self.assertTrue(seam_audit(c,w,e,unary_union([w,e,c]))["touchesBothDistricts"])
    def test_existing_geometry_wins_overlap(self):
        source=empty();source["dc"]["surfaces"]=[["sidewalk",rect(0,0,10,2)]]
        source["osm"]["roads"]=[["residential",6,False,[[0,1],[10,1]]]]
        target=empty();add_clipped(target,source,box(2,0,8,3))
        self.assertAlmostEqual(walk_union(target).area,12)
        self.assertEqual(target["osm"]["roads"][0][3],[[2,1],[8,1]])
    def test_water_and_buildings_block_walking(self):
        d=empty();d["dc"]["surfaces"]=[["sidewalk",rect(0,0,10,2)],["water",rect(3,0,4,2)]]
        d["dc"]["buildings"]=[["existing",rect(6,0,7,2)]]
        self.assertAlmostEqual(walk_union(d).area,16)
if __name__=="__main__":unittest.main()
