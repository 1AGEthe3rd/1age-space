import unittest
from hq2_public_connection import allowed,build,graph_review,road_records,REGION,ORIGIN,METERS
def geo(x,z):return {"lon":ORIGIN[0]+x/METERS[0],"lat":ORIGIN[1]+z/METERS[1]}
def way(i,ids,points,**tags):return {"type":"way","id":i,"nodes":ids,"geometry":[geo(*p) for p in points],"tags":{"highway":"residential",**tags}}
def polygon(l,t,r,b,description):
    pts=[geo(*p) for p in [(l,t),(r,t),(r,b),(l,b),(l,t)]]
    return {"properties":{"DESCRIPTION":description},"geometry":{"type":"Polygon","coordinates":[[[p["lon"],p["lat"]] for p in pts]]}}
class Review(unittest.TestCase):
    def test_filters(self):
        for tags in [{"access":"private"},{"bridge":"yes"},{"layer":"1"},{"tunnel":"yes"},{"military":"yes"},{"highway":"service"},{"foot":"no"}]:
            self.assertFalse(allowed({"highway":"residential",**tags}))
    def test_topology_only(self):
        a=way(1,[1,2],[(-1540,-970),(-1100,-970)])
        b=way(2,[2,3],[(-1100,-970),(-700,-970)])
        data=build({"roads":[a,b],"sidewalks":[polygon(-1539,-968,-1500,-966,"Sidewalk"),polygon(-1200,-950,-1190,-948,"Stairs")],"water":[]},{})
        self.assertTrue(data["report"]["graph"]["sharedNodeCrossStripCandidate"])
        self.assertEqual(data["report"]["sidewalks"],1)
        self.assertIsNotNone(data["report"]["spawn"])
        self.assertFalse(data["report"]["activated"])
        b["nodes"]=[4,3]
        self.assertFalse(build({"roads":[a,b]},{})["report"]["graph"]["sharedNodeCrossStripCandidate"])
    def test_fail_closed(self):
        data=build({"roads":[way(1,[1,2],[(-1540,-970),(-700,-970)])],"sidewalks":[polygon(-1539,-968,-1500,-966,"Sidewalk")]},{"water":"unavailable"})
        self.assertIsNone(data["report"]["spawn"])
        self.assertEqual(data["report"]["sidewalks"],0)
if __name__=="__main__":unittest.main()
