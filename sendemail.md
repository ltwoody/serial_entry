## email sending from .xlsx upload file
## create Page call "Email Tracking Sent"
## this application is deploy on docker.
### don't forget to add this page to Navigation bar too.
- this page has UX/UI like apple.com which clean modern and minimal design.
- this page just let user upload .xlsx file
- in this page i want user can create pattern of email by themself and can save a pattern for use on other task in the future.
- when upload completed. show counting rows , available columns to use. and allow user to select a pattern to use. if pattern still empty. just told them to create a pattern before sending an email.
- which user can naming "Subject" by themself
- can create body pattern and get value for any column by drag and drop on body. to let applicaion run a loop to send an email.
-i will give you an example of code that i already used.

#####
import pandas as pd
import smtplib
import time
import os
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from tqdm import tqdm
from datetime import datetime

# 1. Setup Configuration
SENDER_DISPLAY_NAME = "ระบบแจ้งเลขพัสดุ" // this need to fix on backend
BASE_SUBJECT = "Order Tracking"  // this should let user create on create a pattern
SENDER_EMAIL = "a@a.com" // this should set on backend
SENDER_PASSWORD = "xxxxxxxxxxxx" // this should set on backend
SMTP_SERVER = "smtp-mail.outlook.com"  // this should set on backend
SMTP_PORT = 587 // this should set on backend

BATCH_LIMIT = 249 // this should set on backend
LOG_FILE = "../log/film/sent_log.csv" // this should set on backend, and should change where to deal with email count to send more than 249
DATA_FILE = "../file_master/film_tracking/tracking_email.xlsx" // this is where my program read an origin file

# 2. Load Data
# Assuming columns are named: 'jobid', 'email', 'tracking'
df = pd.read_excel(DATA_FILE)

# 3. Filter Sent IDs
if os.path.exists(LOG_FILE):
    sent_ids = pd.read_csv(LOG_FILE)['jobid'].astype(str).tolist()
else:
    sent_ids = []

# Filter out already sent jobs
to_send = df[~df['jobid'].astype(str).isin(sent_ids)].head(BATCH_LIMIT)

# 4. Outlook Connection
try:
    server = smtplib.SMTP(SMTP_SERVER, SMTP_PORT)
    server.ehlo()
    server.starttls()
    server.login(SENDER_EMAIL, SENDER_PASSWORD)
except Exception as e:
    print(f"Connection Error: {e}")
    exit()

print(f"Starting batch: {len(to_send)} emails to send.")

# 5. Sending Loop
for index, row in tqdm(to_send.iterrows(), total=to_send.shape[0], desc="Sending Tracking"):
    jobid = str(row['jobid'])
    usrname = str(row['name'])
    recipient_email = row['email']
    tracking = str(row['tracking'])
    if pd.api.types.is_datetime64_any_dtype(df['send_date']) or isinstance(row['send_date'], datetime):
        send_date = row['send_date'].strftime('%d/%m/%Y')
    else:
        send_date = str(row['send_date'])

    msg = MIMEMultipart()
    msg['From'] = f"{SENDER_DISPLAY_NAME} <{SENDER_EMAIL}>"
    msg['To'] = recipient_email
    msg['Subject'] = f"{BASE_SUBJECT}: {jobid} : {usrname}"

    # Use HTML for the body to hide the rewritten URL
    ## ต้องแก้วันที่ โดยอิงจากไฟลื Tracking
    html_body = f"""
    <html>
    <body>
        <p>เรียน คุณลูกค้า</p>
        <p>ทางเราได้จัดส่งสินค้าตัวใหม่ให้เรียบร้อยแล้ว ณ วันที่ <strong>{send_date}</strong> โดยขนส่งไปรษณีย์ไทย<br>
        หมายเลขติดตามพัสดุ: <strong>{tracking}</strong></p>
        
        <p>ระยะเวลาจัดส่งประมาณ 3–5 วันทำการ<br> 
        (ไม่รวมวันเสาร์–อาทิตย์ และวันหยุดนักขัตฤกษ์)</p>

        <p>ตรวจสอบสถานะการขนส่งได้ที่: <a href="https://track.thailandpost.com/">https://track.thailandpost.com/</a></p>

        <p><small>หมายเหตุ:<br> 
        กรณีลูกค้าติดตั้งฟิล์มด้วยตนเอง หากฟิล์มเกิดความเสียหายอีกครั้ง ทางบริษัทขอสงวนสิทธิ์ในการเคลมทุกกรณี</small></p>
        
        <hr>

        <p>Dear Customer,</p>
        <p>We have shipped a new product to you via Thailand Post on <strong>{send_date}</strong>.<br>
        Tracking number: <strong>{tracking}</strong></p>
        
        <p>Delivery time is approximately 3–5 business days.</p>

        <p>You can track the shipment at: <a href="https://track.thailandpost.com/">https://track.thailandpost.com/</a></p>

        <p><small>Note:<br> 
        If the film is installed by the customer and gets damaged again, the company reserves the right to decline any claims.</small></p>

        <p>Best regards,</p>
    </body>
    </html>
    """
    
    msg.attach(MIMEText(html_body, 'html'))

    try:
        server.send_message(msg)
        
        # Log success
        with open(LOG_FILE, "a") as f:
            if os.path.getsize(LOG_FILE) == 0:
                f.write("jobid\n")
            f.write(f"{jobid}\n")
        
        time.sleep(1.2) # Slight delay to keep Outlook happy
    except Exception as e:
        tqdm.write(f"Failed to send Job {jobid}: {e}")

server.quit()
print(f"Batch completed.")
#

so after user upload a file. select a pattern.
then click on "Send"
application should show a processing of send an email.
when error just skip and show a user which jobid and email is an error.
to let them know they need to fix and upload file again to resend it.
-- need to delete an upload file after task sending is completed. no matter what is has an error or not if it run from first row to last row it will count a completed.