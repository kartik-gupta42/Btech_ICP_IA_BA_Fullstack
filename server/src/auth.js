import jwt from 'jsonwebtoken';
export const signToken = user => jwt.sign({sub:user._id.toString(),role:user.role}, process.env.JWT_SECRET, {expiresIn:'8h'});
export function auth(req,res,next){ const token=req.headers.authorization?.replace('Bearer ',''); if(!token) return res.status(401).json({success:false,error:{code:'UNAUTHENTICATED',message:'Authentication required'}}); try{req.auth=jwt.verify(token,process.env.JWT_SECRET);next()}catch{return res.status(401).json({success:false,error:{code:'UNAUTHENTICATED',message:'Invalid or expired token'}})} }
export const admin=(req,res,next)=>req.auth?.role==='ADMIN'?next():res.status(403).json({success:false,error:{code:'FORBIDDEN',message:'Admin access required'}});
