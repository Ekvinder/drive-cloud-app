import express from "express";
import { uploadFile , getFiles, getFileById, renameFile,deleteFile,createFolder,getFolders,getTrash, searchItems} from "../controllers/fileController.js";
import { upload } from "../middleware/uploadMiddleware.js";
import { protect } from "../middleware/authMiddleware.js";


const router = express.Router();


router.post("/upload", protect, upload.single("file"), uploadFile);

// Get all files (not deleted)
router.get("/", protect, getFiles);

// Static routes first to avoid ":id" capturing
// Create folder
router.post("/folders", protect, createFolder);

// Get folders
router.get("/folders", protect, getFolders);

// Get trash files
router.get("/trash", protect, getTrash);

// search files and folders
router.get("/search",protect,searchItems)

// Param routes after static ones
// Rename file (PUT support)
router.put("/:id", protect, renameFile);

// Rename file
router.patch("/:id/rename", protect, renameFile,async(req,res) =>{
    console.log('File ID:', req.params.id);
  console.log('New Name:', req.body.newName);
});

// Soft delete file
router.delete("/:id", protect, deleteFile);

// Get a single file by ID
router.get("/:id", protect, getFileById);




export default router;
