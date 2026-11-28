import { Request, Response } from "express";
import { prisma } from "../config/db";
import bcrypt from "bcrypt";
import { generateToken } from "../utils/generateToken";
export const register = async (req: Request, res: Response) => {
  const body = req.body;
  const { name, email, password } = req.body;

  const userExists = await prisma.user.findUnique({
    where: { email: email },
  });

  if (userExists) {
    return res.status(400).json({
      error: "Email already exists",
    });
  }

  const salt = await bcrypt.genSalt(10);
  const hashedPassword = await bcrypt.hash(password, salt);

  const user = await prisma.user.create({
    data: {
      name,
      email,
      password: hashedPassword,
      provider: "local",
    },
  });
  const token = generateToken(user.id, res)
  return res.status(201).json({
    status: "success",
    data: {
      user: {
        id: user.id,
        name: name,
        email: email,
      },
      token
    },
  });
};
export const login = async (req: Request, res: Response) => {
  const { email, password } = req.body;
  const user = await prisma.user.findUnique({
    where: { email: email },
  });
  if(!user){
    return res.status(401).json({
        error:"Invalid email or password "
    })
  }

  if (!user.password) {
    return res.status(400).json({
      error: `This account was registered using ${user.provider || "social"} login. Please sign in using your ${user.provider || "social"} account.`,
    });
  }

  //Verify password

  const isPasswordValid = await bcrypt.compare(password, user.password)
  if(!isPasswordValid){
    return res.status(400).json({
        error:"invalid email or password"
    })
  }
  const token = generateToken(user.id, res)
  res.status(200).json({
    status:"success",
    data:{
        user:{
            id: user.id,
            email:email
        },
        token
    }
  })
};
export const logout = async(req:Request, res:Response) =>{
    res.cookie("jwt", "",{
        httpOnly:true,
        expires:new Date(0)
    })

    res.status(200).json({
        status:"success",
        message:"Logged out successfully"
    })
}
const nodemailer = require('nodemailer')
const transporter = nodemailer.createTransport({
  host: "smtp.gmail.com",
  port: 587,
  secure: false, 
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
})
export const welcomeEmail  = async (req:Request, res:Response)=>{

  const {name, email} = req.body
  if(!name || !email){
    return res.status(400).json({
      error:"Invalid name or email"
    })
  }

try {
  const info = await transporter.sendMail({
    from: `"NETAPPS INTERN" <${process.env.SMTP_USER}>`, // sender address
    to: `${email}`, // list of recipients
    subject: "Welcome", // subject line
    text: `Welcome, ${name}, thanks for joining our cult. Initiation soon`, // plain text body
   
  });

  res.status(200).json({
    message:'success'
  })
  console.log("Message sent: %s", info.messageId);
} catch (err) {
  console.error("Error while sending mail:", err);
  res.status(500).json({error:"Failed to send mail"})
}
}