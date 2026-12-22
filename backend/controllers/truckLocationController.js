const TruckLocation = require('../models/truckLocationModel');
const authMiddleware = require('../middleware/authMiddleware');
const authorize = require('../middleware/authorize');
const User = require('../models/userModel');

module.exports = (app) => {

	//Insert Real Time Moderator Location
	app.post('/api/truck-location', authMiddleware, authorize("moderator"), async (req, res) => {
			const {lat, lng} = req.body;
			const truckId = req.user.id;

		try {

			const moderator = await User.findById(req.user.id);

			if (lat == null || lng == null) {
				return res.status(400).json({error: "Missing data"});
			}

			console.log(truckId);

			const truckLocation = await TruckLocation.create({
				truckId,
				location: {
					lat,
					lng
				},
				lga: moderator.lga
			});

			return res.status(201).json(truckLocation);
		} catch (err) {
			return res.status(500).json(err);
		}

	});

	app.get('/api/truck-latest-location-admin', authMiddleware, authorize("admin"), async (req, res) => {


		try {
			const admin = await User.findById(req.user.id);

			const startOfToday = new Date();
			startOfToday.setHours(0, 0, 0, 0);

			const truckLatestLocation = await TruckLocation.aggregate([
				{
					$match: {
						createdAt: { $gte: startOfToday},
						lga: admin.lga
					}
				},

				{
					$sort: {
						truckId: 1,
						createdAt: -1
					}
				},

				{
					$group: {
						_id: "$truckId",
						lat: {$first: { $toDouble: "$location.lat"} },
						lng: {$first: { $toDouble: "$location.lng"} },
						createdAt: {$first: "$createdAt"}
					}
				}
			]);

			res.status(200).json(truckLatestLocation);
		} catch (err) {
			return res.status(500).json(err);
		}
	});

	//Returns Moving Truck Locations To Super Admin
	app.get('/api/truck-latest-location-super-admin', authMiddleware, authorize("super_admin"), async (req, res) => {

		try {
			const startOfToday = new Date();
			startOfToday.setHours(0, 0, 0, 0);

			const truckLatestLocation = await TruckLocation.aggregate([
				{
					$match: {
						createdAt: { $gte: startOfToday}
					}
				},

				{
					$sort: {
						truckId: 1,
						createdAt: -1
					}
				},

				{
					$group: {
						_id: "$truckId",
						lat: {$first: { $toDouble: "$location.lat"} },
						lng: {$first: { $toDouble: "$location.lng"} },
						createdAt: {$first: "$createdAt"}
					}
				}
			]);

			res.status(200).json(truckLatestLocation);
		} catch (err) {
			return res.status(500).json(err);
		}
	});
}