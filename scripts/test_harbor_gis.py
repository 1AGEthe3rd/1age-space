import tempfile, unittest
from pathlib import Path
from harbor_gis import build,project,building_metadata
def feature(id,bounds,**props):
    l,t,r,b=bounds
    return {"type":"Feature","properties":{"OBJECTID":id,**props},"geometry":{"type":"Polygon","coordinates":[[[l,t],[r,t],[r,b],[l,b],[l,t]]]}}
class HarborGIS(unittest.TestCase):
    def test_projection_and_classification(self):
        self.assertEqual(project(-76.98865,38.86735),(0,0))
        self.assertEqual(building_metadata("alx-buildings",{"BUSE":1,"BTYPE":"Townhouse"})["use"],"residential")
        self.assertEqual(building_metadata("pg-buildings",{"HEIGHT":20,"ROOF_TYPE":"Gable"})["heightMeters"],6.1)
        self.assertEqual(building_metadata("pg-buildings",{"ROOF_TYPE":"Gable"})["use"],"unknown")
    def test_build_review_tiles(self):
        collections={"pg-buildings":[feature(1,(-77.015,38.783,-77.0149,38.7831),HEIGHT=20)],"alx-buildings":[feature(2,(-77.045,38.803,-77.0449,38.8031),BUSE=1,STORIES=2)],"potomac-water":[feature(3,(-77.039,38.79,-77.029,38.80))]}
        with tempfile.TemporaryDirectory() as tmp:
            report=build(collections,Path(tmp))
            self.assertEqual(report["buildingCount"],2)
            self.assertEqual(report["residentialCount"],1)
            self.assertGreater(report["waterAreaSquareMeters"],0)
            self.assertGreater(report["tileCount"],2)
            self.assertEqual(report["status"],"review-only")
if __name__=="__main__":unittest.main()
