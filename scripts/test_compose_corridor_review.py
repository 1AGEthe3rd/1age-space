import unittest
from compose_corridor_review import compose
class ComposeTest(unittest.TestCase):
 def test_same_origin_and_no_fabricated_roads(self):
    b={"status":"review-only","buildings":[{"osmId":1,"building":"house","use":"residential","name":"private","rings":[[[320,320],[330,320],[330,330],[320,320]]]}]}
    h={"status":"review-only","ways":{"2":{"highway":"motorway","lanes":"3","bridge":"yes"}},"tiles":{"1_1":[{"osmId":2,"points":[[350,320],[350,400]]}]},"junctions":[{"osmId":3,"ref":"1","point":[350,320]}]}
    d=compose(b,h,"test");self.assertEqual(d["origin"],[320,320]);self.assertEqual(d["buildings"][0]["rings"][0][0],[0,0]);self.assertIsNone(d["buildings"][0]["name"]);self.assertEqual(d["roads"][0][8][0],[30,0]);self.assertEqual(d["roads"][0][4],"yes");self.assertEqual(d["junctions"][0][2],[30,0])
if __name__=="__main__":unittest.main()
