import unittest
from expansion_plan import plan, corridor, ORIGIN, METRES, SIZE


class ExpansionPlanTest(unittest.TestCase):
    def setUp(self):
        self.manifest = dict(origin=list(ORIGIN), metersPerDegree=list(METRES), size=SIZE,
                             tiles=[dict(x=0, z=0)], places={"Start": [0, 0]})
        self.route = {"radius": 1, "stops": [
            dict(name="Start", osm_node=1, lon=ORIGIN[0], lat=ORIGIN[1]),
            dict(name="New", osm_node=2, lon=ORIGIN[0]+4000/METRES[0], lat=ORIGIN[1])
        ]}

    def test_existing_tiles_and_access_point_preserved(self):
        p = plan(self.manifest, self.route)
        self.assertNotIn((0,0), p["new_cells"])
        self.assertNotIn("Start", p["places"])
        self.assertEqual(p["places"]["New"], [4000,0])
        self.assertEqual(p["total_tiles"], p["existing_tiles"] + len(p["new_cells"]))
        self.assertEqual(self.manifest["places"], {"Start": [0,0]})

    def test_continuous_corridor(self):
        result = corridor([(0, 0), (6000, 0)], 0)
        self.assertEqual(result, {(0,0),(1,0),(2,0),(3,0)})

    def test_coordinate_frame_cannot_change(self):
        self.manifest["size"] = 1000
        with self.assertRaises(ValueError):
            plan(self.manifest, self.route)

    def test_out_of_dem_is_not_silently_clamped(self):
        self.route["stops"][1]["lat"] = -8.02
        with self.assertRaisesRegex(ValueError, "elevation"):
            plan(self.manifest, self.route)

    def test_access_point_requires_nearby_road(self):
        self.route["stops"][1]["access"] = dict(x=4002, z=5, osm_way=123)
        self.assertEqual(plan(self.manifest, self.route)["places"]["New"], [4002, 5])
        self.route["stops"][1]["access"]["x"] = 5000
        with self.assertRaisesRegex(ValueError, "within 100 m"):
            plan(self.manifest, self.route)

    def test_disconnected_extension_is_rejected(self):
        for stop in self.route["stops"]:
            stop["name"] += "x"
            stop["lon"] += .4
        with self.assertRaisesRegex(ValueError, "intersect"):
            plan(self.manifest, self.route)


if __name__ == "__main__":
    unittest.main()
