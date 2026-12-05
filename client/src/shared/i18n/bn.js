// Bangla for components shared by the website and the admin panel (shared/components)
// and the shared form validation messages (shared/utils/validation.js, shared/lib/demoOtp.js).
const bn = {
  // OTP / resend / demo notice
  'Verification code': 'যাচাইকরণ কোড',
  'Digit {n} of {length}': '{length}টির মধ্যে {n} নম্বর সংখ্যা',
  'A new code is on its way.': 'নতুন কোড পাঠানো হচ্ছে।',
  'Didn’t get the code?': 'কোড পাননি?',
  'Resend in': 'আবার পাঠানো যাবে',
  'Resend code': 'আবার কোড পাঠান',
  'Sending…': 'পাঠানো হচ্ছে…',
  'Demo mode:': 'ডেমো মোড:',
  'email sending isn’t connected yet. Your code is': 'ইমেইল পাঠানো এখনো চালু হয়নি। আপনার কোড হলো',
  'Enter all {n} digits.': '{n}টি সংখ্যাই লিখুন।',

  // validation (shared/utils/validation.js)
  'Enter a valid email address.': 'একটি সঠিক ইমেইল ঠিকানা লিখুন।',
  'Enter a valid Bangladeshi number, e.g. 01712 345678.': 'একটি সঠিক বাংলাদেশি নম্বর লিখুন, যেমন 01712 345678।',
  'Use at least 8 characters.': 'কমপক্ষে ৮টি অক্ষর ব্যবহার করুন।',
  'Use at least 10 characters.': 'কমপক্ষে ১০টি অক্ষর ব্যবহার করুন।',
  'Use letters and at least one number.': 'অক্ষর এবং কমপক্ষে একটি সংখ্যা ব্যবহার করুন।',
  'Passwords do not match.': 'পাসওয়ার্ড মিলছে না।',

  // one-time codes (shared/lib/demoOtp.js)
  'This code has expired. Please request a new one.': 'এই কোডের মেয়াদ শেষ হয়ে গেছে। অনুগ্রহ করে নতুন কোড চান।',
  'Too many wrong attempts. Please request a new code.': 'অনেকবার ভুল চেষ্টা হয়েছে। অনুগ্রহ করে নতুন কোড চান।',
  'That code is not correct. Check your email and try again.': 'কোডটি সঠিক নয়। ইমেইল দেখে আবার চেষ্টা করুন।',
  'This reset session has expired. Please start again.': 'পাসওয়ার্ড রিসেটের মেয়াদ শেষ হয়ে গেছে। অনুগ্রহ করে আবার শুরু করুন।',

  // generic
  'Something went wrong. Please try again.': 'কিছু একটা ভুল হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।',
  Loading: 'লোড হচ্ছে',
  Close: 'বন্ধ করুন',
  'Show password': 'পাসওয়ার্ড দেখান',
  'Hide password': 'পাসওয়ার্ড লুকান',
};

export default bn;
