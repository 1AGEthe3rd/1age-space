import unittest
from civilian_corridor_review import pack
class Review(unittest.TestCase):
 def test_no_private_attributes_and_no_restricted_uses(self):
  coords=[{"lat":38.64,"lon":-77.30},{"lat":38.64,"lon":-77.2999},{"lat":38.6401,"lon":-77.2999},{"lat":38.6401,"lon":-77.30},{"lat":38.64,"lon":-77.30}]
  base={"type":"way","id":1,"geometry":coords}
  data=pack([{**base,"tags":{"building":"house","name":"private","addr:housenumber":"123","owner":"private"}},{**base,"id":2,"tags":{"building":"retail","name":"Example Shop"}},{**base,"id":3,"tags":{"building":"yes","military":"yes"}},{**base,"id":4,"tags":{"building":"retail","access":"private"}}],(38.637,-77.302,38.653,-77.284))
  self.assertEqual(len(data["buildings"]),2);self.assertNotIn("name",data["buildings"][0]);self.assertNotIn("owner",data["buildings"][0]);self.assertEqual(data["buildings"][1]["name"],"Example Shop")
if __name__=="__main__":unittest.main()
