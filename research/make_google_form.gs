function makeSurvey() {
  var form = FormApp.create("How do you split and settle shared expenses?");
  form.setDescription("This is for a student product project. It takes about 3 minutes and is anonymous. Please don't include names, phone numbers, UPI IDs or bank details. By submitting, you agree that your answers can be used in the project in anonymous form.");
  form.setConfirmationMessage("Thank you! If you're open to a 15-minute chat about this, please message me directly.");
  form.setCollectEmail(false);
  var questions = [
    ["one", "In the last 3 months, have you shared a cost with other people (trip, food, rent, a gift)?", "", ["Yes", "No"]],
    ["many", "How do you usually keep track of who owes what?", "", ["Splitwise", "Another splitting app", "Split feature in Google Pay, PhonePe or Paytm", "WhatsApp messages", "Notes or a spreadsheet", "I just remember", "We don't keep track"]],
    ["one", "Think of the most recent shared cost that is MORE than 7 days old. Who was it with?", "Please answer the next questions about this one cost only, even if it went smoothly.", ["Friends on a trip", "Friends (food, movie, party)", "Flatmates", "Colleagues", "Partner", "Family", "Other"]],
    ["one", "What was your part in it?", "", ["I paid first and others owed me", "Someone else paid and I owed them", "Both: I paid for some things and owed for others"]],
    ["one", "Roughly how much was one person's share?", "", ["Under ₹500", "₹500 to ₹2,000", "₹2,001 to ₹5,000", "Over ₹5,000", "Not sure"]],
    ["one", "How long did it take until EVERYONE had paid their share?", "", ["Same day", "2 to 7 days", "8 to 30 days", "More than 30 days", "Someone still hasn't paid", "We never planned to settle it exactly", "I don't know"]],
    ["many", "Did anything slow it down?", "", ["Nothing, it was quick", "Waiting for the trip or month to end, or for all bills to be added", "The amount looked wrong or wasn't clear", "It wasn't clear who should pay whom", "We disagreed on how to split it", "Someone forgot or kept putting it off", "Someone was short of money", "Someone avoided paying or ignored it", "It felt uncomfortable to ask for the money", "The amount felt too small to bother with", "Paying itself was a problem (no UPI ID, failed payment)", "Other"]],
    ["one", "Before paying, did anyone check or question the amount?", "", ["Yes, and it delayed the payment", "Yes, but it didn't delay anything", "No", "Not sure"]],
    ["one", "Did anyone have to ask for the money?", "", ["No, people paid without being asked", "Yes, asked once", "Yes, asked more than once", "Someone wanted to ask but didn't", "Not sure"]],
    ["one", "After people paid, was it marked as paid wherever you keep track?", "", ["Yes, all of it", "Only some of it", "No, it still showed as owed", "We don't keep track anywhere", "Nobody has paid yet", "Not sure"]],
    ["text", "In a line or two, what happened with this cost?", "Please don't use names.", []]
  ];
  questions.forEach(function (q, i) {
    var item = q[0] === "many" ? form.addCheckboxItem() : q[0] === "text" ? form.addParagraphTextItem() : form.addMultipleChoiceItem();
    item.setTitle(q[1]).setHelpText(q[2]).setRequired(q[0] !== "text");
    if (i === 0) {
      item.setChoices([
        item.createChoice("Yes", FormApp.PageNavigationType.CONTINUE),
        item.createChoice("No", FormApp.PageNavigationType.SUBMIT)
      ]);
      form.addPageBreakItem().setTitle("About your shared costs");
    } else if (q[0] !== "text") {
      item.setChoiceValues(q[3]);
    }
  });
  Logger.log("Open your form here: " + form.getEditUrl());
}
