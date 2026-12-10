import unittest
from northern_neighborhood_review import geo_bounds,apply_layer,acquire
class Review(unittest.TestCase):
 def setUp(self):
    self.base={"origin":[8320,-25280],"bounds":[-640,-640,640,640],"roads":[[1]],"buildings":[],"acquired":0}
    s,w,n,e=geo_bounds(self.base)
    a,b=(s+n)/2,(w+e)/2
    self.nodes=[{"lat":a,"lon":b},{"lat":a,"lon":b+.0001},{"lat":a+.0001,"lon":b+.0001},{"lat":a+.0001,"lon":b},{"lat":a,"lon":b}]
    self.bounds=(s,w,n,e)
 def test_preserves_source_origin_and_privacy(self):
    row={"id":11,"type":"way","geometry":self.nodes,"tags":{"building":"house","name":"private name","addr:housenumber":"123"}}
    self.assertEqual(apply_layer(self.base,"buildings",[row],self.bounds),1)
    b=self.base["buildings"][0];self.assertNotIn("name",b);self.assertNotIn("addr:housenumber",b)
    self.assertTrue(all(abs(v)<=640 for p in b["rings"][0] for v in p))
 def test_partial_layer_results_preserved(self):
    def fetch(bounds,layer):
      if layer=="streets":raise RuntimeError("test source unavailable")
      if layer=="parks":return [{"type":"way","id":12,"geometry":self.nodes,"tags":{"leisure":"park"}}]
      return []
    d,r=acquire(self.base,fetch)
    self.assertEqual(d["coverageStatus"]["streets"],"unavailable");self.assertEqual(d["coverageStatus"]["parks"],"acquired");self.assertEqual(len(d["parks"]),1);self.assertEqual(d["roads"],[[1]])
    self.assertEqual(d["coverageStatus"]["buildings"],"acquired");self.assertEqual(d["acquired"],0)
if __name__=="__main__":unittest.main()
