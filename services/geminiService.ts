import { GoogleGenAI } from "@google/genai";
import { ProcessedFile } from "../types";

// User provided API key MUST be used directly from process.env.API_KEY
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const formatLessonPlan = async (rawText: string, files: ProcessedFile[] = []): Promise<string> => {
  if (!rawText.trim() && files.length === 0) {
    throw new Error("请输入教案内容或上传文件");
  }

  // Construct parts for the request
  const parts: any[] = [];
  
  // Analyze files to pass relevant metadata into the prompt text
  let pdfPageCount = 0;
  let hasImage = false;
  
  // LIMIT: Max 2 images to strictly prevent payload size errors (500 Rpc failed)
  let imageCount = 0;
  const MAX_IMAGES = 2;
  
  files.forEach(file => {
    if (file.type === 'image') {
      if (imageCount < MAX_IMAGES) {
        parts.push({
          inlineData: {
            mimeType: file.mimeType,
            data: file.data
          }
        });
        hasImage = true;
        imageCount++;
      }
    } else if (file.type === 'pdf') {
      parts.push({ text: `\n\n**附带 PDF 文件内容 (${file.name})：**\n${file.data}\n` });
      if (file.meta?.pageCount) {
        pdfPageCount += file.meta.pageCount;
      }
    }
  });

  // Dynamic description for materials based on file analysis
  let materialsInstruction = '';
  
  if (pdfPageCount > 0) {
    // FORCE the page count. Do not ask the model to "detect" it, tell the model it IS this.
    materialsInstruction = `资料明细：${pdfPageCount}页动态PPT+教案 (注意：系统底层已检测到PDF物理页数为${pdfPageCount}，必须直接填入此数字，严禁自行修改)`;
  } else {
    materialsInstruction = `资料明细：配套PPT课件+教案 (请仔细查看图片，若包含mp4/mp3或多个文件截图，请如实描述，例如“配套PPT课件+视频+音频”；若仅有文档，则写“配套PPT课件+教案”)`;
  }

  // Base instructions
  let promptText = `
    你是一个严格的幼教资料提取工具。请按照以下规则处理输入的内容：

    **第一部分：基础信息 (Header)**
    必须严格按以下格式输出三行，**每一项必须独占一行**，禁止合并显示：
    课程标题：(请从原文/文件开头提取课程名称)
    班次科目：(请从原文/文件开头提取，格式：班级-领域)
    ${materialsInstruction}

    **第二部分：教案正文 (Body)**
    核心指令：**原封不动复制，保持原始排版**。
    1. **去重**：正文开头**不要**包含“课程标题”和“班次科目”这两行信息（因为第一部分已经提取了）。
    2. **纯文本模式**：直接输出内容，**不要**使用Markdown语法（如不要用**加粗**，不要用#做标题）。
    3. **排版绝对还原**：保留剩余内容的所有换行符、空行、缩进和序号。
    4. **禁止合并**：绝对不要把多行内容合并成一段。

    **第三部分：关键词 (Keywords)**
    - 根据内容生成8-12个SEO标签，以空格分隔（例如：#幼儿园教案 #中班科学 ...）。

    **输出结构（严格使用分隔符）：**

    (第一部分内容)
    <!-- HEADER_END -->
    (第二部分内容)
    <!-- KEYWORDS_SPLIT -->
    (第三部分内容)

    --------------------------------------------------
    **用户输入/文件内容：**
    ${rawText}
  `;

  if (hasImage) {
    promptText += `\n\n**图片分析指令：**\n请优先从图片中识别资料明细（例如寻找文件列表截图中的文件名后缀），以补充资料明细一栏的准确性。`;
  }

  // Add the text prompt as the last part
  parts.push({ text: promptText });

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: { parts },
      config: {
        temperature: 0.1, // Low temperature for extraction accuracy
      }
    });

    const text = response.text;
    if (!text) {
      throw new Error("生成内容为空");
    }
    return text;

  } catch (error: any) {
    console.error("Error calling Gemini API:", error);
    if (error.message && (error.message.includes('500') || error.message.includes('Rpc failed'))) {
       throw new Error("图片数据量过大，API 拒绝处理。请尝试减少上传的图片数量。");
    }
    throw new Error("生成失败，请稍后重试。");
  }
};
