const nodemailer = require('nodemailer');
const Notification = require('../models/Notification');

// Configure NodeMailer transporter (reads from .env)
const createTransporter = () => {
    if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
        return nodemailer.createTransport({
            service: process.env.EMAIL_SERVICE || 'gmail',
            host: process.env.EMAIL_HOST || 'smtp.gmail.com',
            port: process.env.EMAIL_PORT ? parseInt(process.env.EMAIL_PORT) : 587,
            secure: process.env.EMAIL_PORT === '465',
            auth: {
                user: process.env.EMAIL_USER,
                pass: process.env.EMAIL_PASS
            }
        });
    }
    // Return null if credentials are not yet configured in .env
    return null;
};

// Reusable branded email layout generator
const generateEmailTemplate = ({ title, preheader, bodyContent, actionUrl, actionText }) => {
    return `
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>${title}</title>
        <style>
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f6f8fb; margin: 0; padding: 20px; color: #212529; }
            .container { max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.08); }
            .header { background: #1a1e24; padding: 24px 30px; text-align: center; }
            .header h1 { color: #ffffff; margin: 0; font-size: 22px; letter-spacing: 0.5px; }
            .content { padding: 30px; }
            .content h2 { margin-top: 0; color: #111827; font-size: 20px; }
            .content p { line-height: 1.6; color: #4b5563; font-size: 15px; margin: 12px 0; }
            .details-box { background: #f3f4f6; border-left: 4px solid #3b82f6; padding: 15px; border-radius: 4px; margin: 20px 0; font-size: 14px; }
            .button { display: inline-block; padding: 12px 24px; background: #2563eb; color: #ffffff !important; text-decoration: none; border-radius: 6px; font-weight: 600; font-size: 14px; margin: 20px 0; }
            .footer { background: #f9fafb; padding: 20px 30px; text-align: center; font-size: 12px; color: #9ca3af; border-top: 1px solid #e5e7eb; }
        </style>
    </head>
    <body>
        <div class="container">
            <div class="header">
                <h1>Vehicle Insurance System</h1>
            </div>
            <div class="content">
                <h2>${title}</h2>
                ${preheader ? `<p><strong>${preheader}</strong></p>` : ''}
                ${bodyContent}
                ${actionUrl ? `<div style="text-align: center;"><a href="${actionUrl}" class="button">${actionText || 'View in Dashboard'}</a></div>` : ''}
            </div>
            <div class="footer">
                <p>This is an automated operational notification regarding your insurance claim. Please do not reply directly to this email.</p>
            </div>
        </div>
    </body>
    </html>
    `;
};

/**
 * Dispatches an In-App notification and sends an asynchronous NodeMailer email
 */
exports.sendNotification = async ({
    recipientId,
    recipientEmail,
    recipientName = 'Customer',
    senderId = null,
    title,
    message,
    type = 'info',
    relatedClaim = null,
    link = '',
    emailSubject = null,
    emailHtml = null
}) => {
    try {
        // 1. Persist In-App Notification to MongoDB
        if (recipientId) {
            await Notification.create({
                recipient: recipientId,
                sender: senderId,
                title,
                message,
                type,
                relatedClaim,
                link
            });
        }

        // 2. Send NodeMailer Email if email details provided
        if (recipientEmail && (emailSubject || title)) {
            const subject = emailSubject || `[Claim System Alert] ${title}`;
            const htmlContent = emailHtml || generateEmailTemplate({
                title,
                preheader: `Hello ${recipientName},`,
                bodyContent: `<p>${message}</p>`,
                actionUrl: link ? `http://localhost:5173${link}` : 'http://localhost:5173',
                actionText: 'Open System Dashboard'
            });

            const transporter = createTransporter();
            if (transporter) {
                // Async send without blocking execution
                transporter.sendMail({
                    from: process.env.EMAIL_FROM || '"Vehicle Insurance System" <notifications@claimsystem.com>',
                    to: recipientEmail,
                    subject,
                    html: htmlContent
                }).then(info => {
                    console.log(`📧 [Email Sent] Successfully delivered to ${recipientEmail} (ID: ${info.messageId})`);
                }).catch(err => {
                    console.error(`⚠️ [Email Warning] Failed to deliver email to ${recipientEmail}:`, err.message);
                });
            } else {
                console.log(`📬 [Email Simulated] No SMTP config found in .env. To: ${recipientEmail} | Subject: "${subject}"`);
            }
        }
    } catch (error) {
        // Fail-safe: Notification errors must never crash or block business logic
        console.error('⚠️ [NotificationService Error]:', error.message);
    }
};

// Specialized event triggers for State Machine transitions

// Event 1: Claim Submitted by Customer
exports.notifyClaimSubmitted = async ({ claim, customer }) => {
    const amountFormatted = Number(claim.claimAmount).toLocaleString('en-IN');
    await exports.sendNotification({
        recipientId: customer._id,
        recipientEmail: customer.email,
        recipientName: customer.name,
        title: 'Claim Successfully Submitted',
        message: `Your insurance claim for ₹${amountFormatted} has been logged and is awaiting officer assignment.`,
        type: 'info',
        relatedClaim: claim._id,
        link: '/customer/dashboard',
        emailSubject: `Claim Submitted: Reference #${claim._id}`,
        emailHtml: generateEmailTemplate({
            title: 'Insurance Claim Submitted',
            preheader: `Dear ${customer.name},`,
            bodyContent: `
                <p>We have successfully received your vehicle insurance claim submission.</p>
                <div class="details-box">
                    <strong>Claim ID:</strong> ${claim._id}<br/>
                    <strong>Claim Amount:</strong> ₹${amountFormatted}<br/>
                    <strong>Incident Date:</strong> ${new Date(claim.incidentDate).toLocaleDateString()}<br/>
                    <strong>Status:</strong> Submitted (Pending Review)
                </div>
                <p>Our claims assessment team will review your documentation and assign an officer shortly.</p>
            `,
            actionUrl: 'http://localhost:5173/customer/dashboard',
            actionText: 'Track Your Claim'
        })
    });
};

// Event 2: Admin Assigns Officer (Status ➔ Under Review)
exports.notifyOfficerAssigned = async ({ claim, officer, customer, vehicleReg }) => {
    // 1. Notify Officer
    await exports.sendNotification({
        recipientId: officer._id,
        recipientEmail: officer.email,
        recipientName: officer.name,
        title: 'New Claim Assigned For Review',
        message: `You have been assigned to evaluate Claim #${claim._id} (${vehicleReg || 'Vehicle'}).`,
        type: 'warning',
        relatedClaim: claim._id,
        link: `/officer/review/${claim._id}`,
        emailSubject: `Action Required: New Assessment Assigned (#${claim._id})`,
        emailHtml: generateEmailTemplate({
            title: 'New Claim Inspection Assigned',
            preheader: `Hello Officer ${officer.name},`,
            bodyContent: `
                <p>An administrator has assigned you to perform an assessment for a vehicle insurance claim.</p>
                <div class="details-box">
                    <strong>Claim ID:</strong> ${claim._id}<br/>
                    <strong>Vehicle Reg:</strong> ${vehicleReg || 'N/A'}<br/>
                    <strong>Claimed Amount:</strong> ₹${Number(claim.claimAmount).toLocaleString('en-IN')}<br/>
                    <strong>Customer:</strong> ${customer?.name || 'Customer'} (${customer?.phone || 'N/A'})
                </div>
                <p>Please log in to your officer terminal to inspect the evidence photos and submit your assessment.</p>
            `,
            actionUrl: `http://localhost:5173/officer/review/${claim._id}`,
            actionText: 'Review & Assess Claim'
        })
    });

    // 2. Notify Customer of Progress
    if (customer) {
        await exports.sendNotification({
            recipientId: customer._id,
            recipientEmail: customer.email,
            recipientName: customer.name,
            title: 'Officer Assigned to Your Claim',
            message: `Inspection officer ${officer.name} has been assigned to evaluate your claim documents.`,
            type: 'info',
            relatedClaim: claim._id,
            link: '/customer/dashboard'
        });
    }
};

// Event 3: Officer Completes Assessment (Status ➔ Approved / Rejected)
exports.notifyAssessmentCompleted = async ({ claim, officer, customer, decision, estimatedAmount, remarks }) => {
    const isApproved = decision === 'Approved';
    const amountText = isApproved ? `₹${Number(estimatedAmount).toLocaleString('en-IN')}` : '₹0';

    await exports.sendNotification({
        recipientId: customer._id,
        recipientEmail: customer.email,
        recipientName: customer.name,
        title: isApproved ? '🎉 Claim Assessment Approved' : '⚠️ Claim Assessment Rejected',
        message: isApproved 
            ? `Your claim was approved for ${amountText} by Officer ${officer.name}. Payout is pending administrative settlement.`
            : `Your claim assessment was rejected by Officer ${officer.name}. Remarks: ${remarks}`,
        type: isApproved ? 'success' : 'danger',
        relatedClaim: claim._id,
        link: '/customer/dashboard',
        emailSubject: isApproved ? `Claim Approved (#${claim._id})` : `Claim Assessment Notice (#${claim._id})`,
        emailHtml: generateEmailTemplate({
            title: isApproved ? 'Claim Assessment Approved' : 'Claim Assessment Rejected',
            preheader: `Dear ${customer.name},`,
            bodyContent: `
                <p>Officer <strong>${officer.name}</strong> has completed the evaluation of your claim.</p>
                <div class="details-box" style="border-left-color: ${isApproved ? '#10b981' : '#ef4444'};">
                    <strong>Decision:</strong> ${decision}<br/>
                    <strong>Approved Payout Amount:</strong> ${amountText}<br/>
                    <strong>Officer Remarks:</strong> ${remarks || 'None provided'}
                </div>
                <p>${isApproved ? 'Our financial department is now processing your payout settlement.' : 'If you believe this decision was made in error, please contact customer support.'}</p>
            `,
            actionUrl: 'http://localhost:5173/customer/dashboard',
            actionText: 'View Assessment in Dashboard'
        })
    });
};

// Event 4: Admin Settles Payout (Status ➔ Settled)
exports.notifySettlementProcessed = async ({ claim, customer, payoutAmount, transactionReference, accountNumber }) => {
    const maskedAccount = accountNumber ? `A/C ending with ••••${accountNumber.slice(-4)}` : 'your registered bank account';

    await exports.sendNotification({
        recipientId: customer._id,
        recipientEmail: customer.email,
        recipientName: customer.name,
        title: '💸 Settlement Payout Dispatched',
        message: `Payout of ₹${Number(payoutAmount).toLocaleString('en-IN')} has been sent to ${maskedAccount}. Txn Ref: ${transactionReference}.`,
        type: 'success',
        relatedClaim: claim._id,
        link: '/customer/dashboard',
        emailSubject: `Payment Confirmation: Payout for Claim #${claim._id}`,
        emailHtml: generateEmailTemplate({
            title: 'Settlement Payout Processed',
            preheader: `Dear ${customer.name},`,
            bodyContent: `
                <p>We are pleased to inform you that your claim settlement has been processed and disbursed.</p>
                <div class="details-box" style="border-left-color: #10b981;">
                    <strong>Disbursed Amount:</strong> ₹${Number(payoutAmount).toLocaleString('en-IN')}<br/>
                    <strong>Transaction Reference:</strong> ${transactionReference}<br/>
                    <strong>Destination:</strong> ${maskedAccount}<br/>
                    <strong>Status:</strong> Settled
                </div>
                <p>The funds should reflect in your bank account shortly according to standard banking clearing schedules.</p>
            `,
            actionUrl: 'http://localhost:5173/customer/dashboard',
            actionText: 'View Claim Receipt'
        })
    });
};

// Event 5: Admin Verifies Insurance Purchase Document
exports.notifyDocumentVerified = async ({ claim, customer, remarks }) => {
    if (!customer) return;
    await exports.sendNotification({
        recipientId: customer._id,
        recipientEmail: customer.email,
        recipientName: customer.name,
        title: '✅ Policy Document Verified',
        message: `Your insurance purchase document for Claim #${claim._id} was verified and passed by Administration. An assessment officer will be assigned shortly.`,
        type: 'info',
        relatedClaim: claim._id,
        link: '/customer/dashboard'
    });
};

// Event 6: Admin Rejects Claim Due to Invalid Insurance Purchase Document
exports.notifyDocumentRejected = async ({ claim, customer, remarks }) => {
    if (!customer) return;
    await exports.sendNotification({
        recipientId: customer._id,
        recipientEmail: customer.email,
        recipientName: customer.name,
        title: '❌ Claim Rejected - Policy Verification Failed',
        message: `Your claim was rejected during administrative document verification. Reason: ${remarks || 'Invalid, expired, or unverified insurance purchase document.'}`,
        type: 'error',
        relatedClaim: claim._id,
        link: '/customer/dashboard',
        emailSubject: `Claim Rejected: Document Verification Failed (Ref #${claim._id})`,
        emailHtml: generateEmailTemplate({
            title: 'Claim Rejected: Policy Verification Failed',
            preheader: `Dear ${customer.name},`,
            bodyContent: `
                <p>Your insurance claim submission has been rejected during initial administrative document verification.</p>
                <div class="details-box" style="border-left-color: #ef4444;">
                    <strong>Claim ID:</strong> ${claim._id}<br/>
                    <strong>Status:</strong> Rejected<br/>
                    <strong>Rejection Reason:</strong> ${remarks || 'Insurance purchase document verification failed (invalid, expired, or fraudulent documentation).'}<br/>
                    <strong>Verification Date:</strong> ${new Date().toLocaleDateString()}
                </div>
                <p>Because the insurance purchase document could not be validated, this claim has been terminated and will not proceed to surveyor inspection.</p>
                <p>If you believe you have uploaded an incorrect document, please submit a new claim with valid policy papers or contact support.</p>
            `,
            actionUrl: 'http://localhost:5173/customer/dashboard',
            actionText: 'View Claim Status'
        })
    });
};
