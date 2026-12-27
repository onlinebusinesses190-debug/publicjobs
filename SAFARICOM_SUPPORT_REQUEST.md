================================================================================
SUBJECT: M-Pesa Ratiba Standing Order — createStandingOrderExternal accepted
         but callback returns 4001
================================================================================

Dear Safaricom Daraka Support,

We are integrating M-Pesa Ratiba (Standing Order) via createStandingOrderExternal.
The creation request is accepted, but the callback returns responseCode 4001.
Below are the full request and response details.

--------------------------------------------------------------------------------
1. API ENDPOINT
--------------------------------------------------------------------------------
POST https://api.safaricom.co.ke/standingorder/v1/createStandingOrderExternal

--------------------------------------------------------------------------------
2. HEADERS
--------------------------------------------------------------------------------
Authorization: Bearer <access_token>
Content-Type: application/json

--------------------------------------------------------------------------------
3. REQUEST PAYLOAD
--------------------------------------------------------------------------------
{
  "StandingOrderName": "PSJobs-b554f5f2-7ab6e65e",
  "ReceiverPartyIdentifierType": "2",
  "TransactionType": "Standing Order Pay Merchant External Third Party",
  "BusinessShortCode": "4574053",
  "PartyA": "[REDACTED phone]",
  "Amount": "20",
  "StartDate": "20261221",
  "EndDate": "20281225",
  "Frequency": "3",
  "CustomStoId": "7ab6e65e-ad1a-4051-b913-ed84f2acbd05",
  "AccountReference": "[REDACTED]",
  "TransactionDesc": "PSJobs Subscr",
  "CallBackURL": "https://publicjobs-jk52.onrender.com/api/ratiba/callback"
}

--------------------------------------------------------------------------------
4. CREATION RESPONSE (HTTP 200)
--------------------------------------------------------------------------------
{
  "ResponseHeader": {
    "responseRefID": "a56e-4513-b327-54788d60bcb417467997",
    "responseCode": "200",
    "responseDescription": "Request accepted for processing"
  },
  "ResponseBody": {
    "responseDescription": "Request accepted for processing",
    "responseCode": "200"
  }
}

--------------------------------------------------------------------------------
5. CALLBACK RECEIVED FROM SAFARICOM (responseCode 4001)
--------------------------------------------------------------------------------
{
  "responseHeader": {
    "responseRefID": "a56e-4513-b327-54788d60bcb417467997",
    "requestRefID": "a56e-4513-b327-54788d60bcb417467997",
    "responseCode": "4001",
    "responseDescription": "Error occurred while processing request. Please advise the customer to validate the request details and retry."
  },
  "responseBody": {
    "responseData": [
      { "name": "TransactionID", "value": "a56e-4513-b327-54788d60bcb417467997" },
      { "name": "ResponseCode", "value": "4001" },
      { "name": "Status", "value": "ERROR" },
      { "name": "Msisdn", "value": "********6396" }
    ]
  }
}

--------------------------------------------------------------------------------
SUMMARY
--------------------------------------------------------------------------------
The createStandingOrderExternal request is accepted by Safaricom (HTTP 200,
responseCode "200", responseDescription "Request accepted for processing"),
but the subsequent callback returns responseCode "4001" — "Error occurred
while processing request."

Our shortcode is 4574053 configured as a Till (ReceiverPartyIdentifierType: "2").

Please advise why standing order processing is rejected after the creation
request is accepted.

================================================================================
