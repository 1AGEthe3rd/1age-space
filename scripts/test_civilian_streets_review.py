import unittest
from civilian_streets_review import pack
class Test(unittest.TestCase):
 def test_public_geometry_and_topology(self):
    pts=[{"lat":38.64,"lon":-77.3},{"lat":38.6401,"lon":-77.2999}]
    base={"type":"way","geometry":pts,"nodes":[1,2]}
    parking=[pts[0],pts[1],{"lat":38.6401,"lon":-77.3},pts[0]]
    rows=[{**base,"id":1,"tags":{"highway":"residential","name":"Example","bridge":"yes"}},{**base,"id":2,"tags":{"highway":"service","access":"private"}},{**base,"id":3,"tags":{"highway":"service","service":"driveway"}},{"type":"way","id":4,"geometry":parking,"tags":{"amenity":"parking","access":"customers"}},{"type":"way","id":5,"geometry":parking,"tags":{"amenity":"parking","access":"private"}}]
    r=pack(rows,(38.637,-77.302,38.653,-77.284),[0,0])
    self.assertEqual(len(r["localRoads"]),1);self.assertEqual(r["localRoads"][0]["nodeIds"],[1,2]);self.assertEqual(r["localRoads"][0]["bridge"],"yes")
    self.assertEqual(len(r["parking"]),1);self.assertEqual(r["parking"][0]["access"],"customers")
if __name__=="__main__":unittest.main()
