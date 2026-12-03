import express from "express";
import {prisma} from '../config/db'
const router = express.Router()
router.get("/", async (req, res) =>{
    const movies = await prisma.movie.findMany()
    return res.status(200).json(movies)
})

export default router