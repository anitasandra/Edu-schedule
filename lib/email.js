import nodemailer from 'nodemailer';

const transporter = nodemailer.createTransporter({
  host: process.env.EMAIL_HOST,
  port: process.env.EMAIL_PORT,
  secure: false, // true for 465, false for other ports
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

export async function sendEmail(to, subject, htmlContent) {
  try {
    const info = await transporter.sendMail({
      from: `"eduSchedule" <${process.env.EMAIL_USER}>`,
      to,
      subject,
      html: htmlContent,
    });
    
    console.log('Email sent:', info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('Email error:', error);
    return { success: false, error: error.message };
  }
}

export function generateEmailTemplate(type, data) {
  const templates = {
    cancellation: {
      subject: `Class Cancelled: ${data.unitName}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="background-color: #f8f9fa; padding: 20px; border-radius: 8px;">
            <h2 style="color: #dc3545; margin-bottom: 20px;">Class Cancelled</h2>
            <p>Dear Student,</p>
            <p>Your class has been cancelled with the following details:</p>
            <div style="background-color: #fff; padding: 15px; border-left: 4px solid #dc3545; margin: 20px 0;">
              <p><strong>Unit:</strong> ${data.unitName}</p>
              <p><strong>Course:</strong> ${data.courseName}</p>
              <p><strong>Semester:</strong> ${data.semester}</p>
              <p><strong>Date:</strong> ${data.date}</p>
              <p><strong>Time:</strong> ${data.startTime} - ${data.endTime}</p>
              <p><strong>Reason:</strong> ${data.reason}</p>
            </div>
            <p>Please check your dashboard for any updates regarding makeup classes.</p>
            <p>Best regards,<br>eduSchedule Team</p>
          </div>
        </div>
      `
    },
    makeup: {
      subject: `Makeup Class Scheduled: ${data.unitName}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="background-color: #f8f9fa; padding: 20px; border-radius: 8px;">
            <h2 style="color: #ffc107; margin-bottom: 20px;">Makeup Class Scheduled</h2>
            <p>Dear Student,</p>
            <p>A makeup class has been scheduled for the following cancelled class:</p>
            <div style="background-color: #fff; padding: 15px; border-left: 4px solid #ffc107; margin: 20px 0;">
              <p><strong>Unit:</strong> ${data.unitName}</p>
              <p><strong>Course:</strong> ${data.courseName}</p>
              <p><strong>Semester:</strong> ${data.semester}</p>
              <p><strong>Original Date:</strong> ${data.originalDate}</p>
              <p><strong>Makeup Date:</strong> ${data.makeupDate}</p>
              <p><strong>Time:</strong> ${data.startTime} - ${data.endTime}</p>
              <p><strong>Room:</strong> ${data.roomName}</p>
            </div>
            <p>Please make sure to attend this makeup class to cover the missed material.</p>
            <p>Best regards,<br>eduSchedule Team</p>
          </div>
        </div>
      `
    },
    checkin: {
      subject: `Class Started: ${data.unitName}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="background-color: #f8f9fa; padding: 20px; border-radius: 8px;">
            <h2 style="color: #28a745; margin-bottom: 20px;">Class Started</h2>
            <p>Dear Student,</p>
            <p>Your class has started:</p>
            <div style="background-color: #fff; padding: 15px; border-left: 4px solid #28a745; margin: 20px 0;">
              <p><strong>Unit:</strong> ${data.unitName}</p>
              <p><strong>Course:</strong> ${data.courseName}</p>
              <p><strong>Semester:</strong> ${data.semester}</p>
              <p><strong>Time:</strong> ${data.startTime} - ${data.endTime}</p>
              <p><strong>Room:</strong> ${data.roomName}</p>
              <p><strong>Started at:</strong> ${data.checkinTime}</p>
            </div>
            <p>Please proceed to the classroom if you haven't already.</p>
            <p>Best regards,<br>eduSchedule Team</p>
          </div>
        </div>
      `
    }
  };

  return templates[type] || templates.general;
}
