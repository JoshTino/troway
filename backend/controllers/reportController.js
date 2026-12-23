const multer = require('../multer/multer');
const Report = require('../models/reportModel');
const User = require('../models/userModel');
const authMiddleware = require('../middleware/authMiddleware');
const authorize = require('../middleware/authorize');
const cloudinary = require('../services/cloudinary');


module.exports = (app) => {

	app.get('/api/report', authMiddleware, authorize("reporter"), async (req, res) => {
		try {
			const userId = req.user.id;
			const report = await Report.find({user: userId});
			res.status(200).json(report);
		} catch (err) {
			res.status(500).json(err);
		}
	});

	app.get('/get_report_edit/:id', authorize("reporter"), async (req, res) => {
		const reportId = req.params.id;

		try {
			const report = await Report.findOne({_id: reportId});

			// If the database query is "true" (report exists) 
			if (report) {
				return res.status(200).json(report);
			}

			// If database query return null (not found)
			res.status(404).json({message: "Report not found"});
		} catch (err) {
			// Handles invalid IDs or database connection issue
			res.status(500).json(err.message);
		}
	});

	app.patch('/api/report/:id', authMiddleware, authorize("reporter"), async (req, res) => {
		const reportId = req.params.id;
		const {category} = req.body;

		try {
			const editReport = await Report.findByIdAndUpdate(reportId, {category: category});
			// await editReport.updateOne({category: category});

			if (editReport) return res.status(200).json(editReport);

			res.status(404).json({message: "Report no found"});
		} catch (err) {
			res.status(500).json(err.message)
		}
	});

	app.delete('/api/report/:id', authMiddleware, authorize("reporter"), async (req, res) => {
		const reportId = req.params.id;


		try {
			const deleteReport = await Report.findByIdAndDelete({_id: reportId});

			/*if (deleteReport.user.toString() !== req.user.id) {
				return res.status(403).json({ message: "Unauthorized" });
			}*/

			if (deleteReport) return res.status(200).json({message: "Report deleted"});

			res.status(400).json({message: "Report not found"});
		} catch (err) {
			res.status(500).json(err.message);
		}
	});

	app.post('/api/report', authMiddleware, authorize("reporter"), multer.upload.single('file'), async (req, res) => {

		const {category, lat, lng} = req.body;
		const file = req.file.filename;
		const userId = req.user.id;

		const reporter = await User.findById(userId).select("lga state");

		const filePath = req.file.path;
		const cloudinaryUrl = await cloudinary.uploader.upload(filePath);
		const cloudinaryImage = cloudinaryUrl.secure_url;

		const data = {
			user: userId,
			file: cloudinaryImage,
			category,
			location: {
				lat,
				lng
			},
			state: reporter.state,
			lga: reporter.lga
		}

		try {
			const newReport = new Report(data);
			await newReport.save();
			await res.json({message: "Request has been submitted", data: newReport});
		} catch (err) {
			res.status(400).json(err);
		}
	});

	//This retrieve all waste report for super admin map
	app.get('/api/all-waste-location', authMiddleware, authorize("super_admin"), async (req, res) => {

		try {
			const getAllWasteLocation = await Report.find();

			if (getAllWasteLocation) return res.status(200).json(getAllWasteLocation);

			res.status(404).json({message: "Reports not found"});
		} catch (err) {
			res.status(500).json(err.message);
		}
	});

	//This retrieve all pending waste report for super admin map
	app.get('/api/pending-waste', authMiddleware, authorize("super_admin"), async (req, res) => {

		try {
			const pendingWaste = await Report.find({status: "pending"});

			if (pendingWaste) return res.status(200).json(pendingWaste);

			res.status(404).json({message: "Reports not found"});
		} catch (err) {
			res.status(500).json(err.message);
		}
	});

	//This retrieve all pending waste report for admin map
	app.get('/api/pending-waste-lga', authMiddleware, authorize("admin"), async (req, res) => {

		try {
			const admin = await User.findById(req.user.id);
			const pendingWaste = await Report.find({status: "pending", lga: admin.lga});

			if (pendingWaste) return res.status(200).json(pendingWaste);

			res.status(404).json({message: "Reports not found"});
		} catch (err) {
			res.status(500).json(err.message);
		}
	});

	//This retrieve all assigned waste report for super admin map
	app.get('/api/assigned-waste', authMiddleware, authorize("super_admin"), async (req, res) => {

		try {
			const assignedWaste = await Report.find({status: "assigned"});

			if (assignedWaste) return res.status(200).json(assignedWaste);

			res.status(404).json({message: "Reports not found"});
		} catch (err) {
			res.status(500).json(err.message);
		}
	});

	//This retrieve all cleared waste report for super admin map
	app.get('/api/cleared-waste', authMiddleware, authorize("super_admin"), async (req, res) => {

		try {
			const clearedWaste = await Report.find({status: "cleared"});

			if (clearedWaste) return res.status(200).json(clearedWaste);

			res.status(404).json({message: "Reports not found"});
		} catch (err) {
			res.status(500).json(err.message);
		}
	});

	//This retrieve number of all pending, assigned and cleared waste report for super admin metric
	app.get('/api/report-stats', authMiddleware, authorize("super_admin"), async (req, res) => {

		try {
			const [total, pending, assigned, cleared] = await Promise.all([
				Report.countDocuments(),
				Report.countDocuments({status: "pending"}),
				Report.countDocuments({status: "assigned"}),
				Report.countDocuments({status: "cleared"})
			]);

			res.status(200).json({
				total,
				pending,
				assigned,
				cleared
			});
		} catch(err) {
			res.status(500).json(err);
		}
	});

	//This retrieve number of all pending, assigned and cleared waste report for admin metric
	app.get('/api/report-stats-admin', authMiddleware, authorize("admin"), async (req, res) => {


		try {

			const admin = await User.findById(req.user.id).select("lga");

			const [total, pending, assigned, cleared] = await Promise.all([
				Report.countDocuments({lga: admin.lga}),
				Report.countDocuments({status: "pending", lga: admin.lga}),
				Report.countDocuments({status: "assigned", lga: admin.lga}),
				Report.countDocuments({status: "cleared", lga: admin.lga})
			]);

			res.status(200).json({
				total,
				pending,
				assigned,
				cleared
			});
		} catch(err) {
			res.status(500).json(err);
		}
	});

	//This retrieve number of total, assigned and cleared waste report for moderator dashboard
	app.get('/api/report-stats-moderator', authMiddleware, authorize("moderator"), async (req, res) => {

		try {

			const [total, assigned, cleared] = await Promise.all([
				Report.countDocuments({assignedTo: req.user.id}),
				Report.countDocuments({status: "assigned", assignedTo: req.user.id}),
				Report.countDocuments({status: "cleared", assignedTo: req.user.id})
			]);

			res.status(200).json({
				total,
				assigned,
				cleared
			});
		} catch(err) {
			res.status(500).json(err);
		}
	});

	// Retrieve percentage of waste categories
	app.get('/api/waste-percentage', authMiddleware, authorize("super_admin"), async (req, res) => {

		try {

			const wasteStats = await Report.aggregate([
			  {
			    $group: {
			      _id: "$category",
			      count: { $sum: 1 }
			    }
			  }
			]);

			const total = wasteStats.reduce((sum, item) => sum + item.count, 0);

			const result = wasteStats.map(item => ({
			  category: item._id,
			  count: item.count,
			  percentage: Number(((item.count / total) * 100).toFixed(2))
			}));

			res.status(200).json(result);

		} catch (err) {
			res.status(500).json(err);
		}
	});

}