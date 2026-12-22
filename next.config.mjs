// สร้างเป็นไฟล์ static; BASE_PATH ใช้ตอน deploy ขึ้น GitHub Pages (เช่น /coffee)
export default { output: "export", basePath: process.env.BASE_PATH || "" };
