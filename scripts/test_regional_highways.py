import unittest
from regional_highways import pack,project
class RegionalTest(unittest.TestCase):
 def test_preserve_tags_and_clip(self):
    bounds=(38.6,-77.2,38.9,-76.9)
    data=[{"type":"way","id":1,"tags":{"highway":"motorway","ref":"I 95","lanes":"4","bridge":"yes"},"geometry":[{"lon":-77.1,"lat":38.65},{"lon":-77.0,"lat":38.7}]},{"type":"node","id":2,"tags":{"highway":"motorway_junction","ref":"152"},"lat":38.7,"lon":-77.0}]
    r=pack(data,bounds)
    self.assertEqual(r["ways"]["1"]["bridge"],"yes")
    self.assertEqual(r["ways"]["1"]["lanes"],"4")
    self.assertGreater(len(r["tiles"]),1)
    self.assertEqual(r["junctions"][0]["ref"],"152")
    self.assertEqual(r["status"],"review-only")
if __name__=="__main__":unittest.main()
