require("dotenv").config();


const stripe = require("stripe")(`${process.env.STRIPE_KEY}`);
const express = require("express");
const cors = require("cors");
const { MongoClient, ServerApiVersion, ObjectId } = require("mongodb");
const serviceAccount = require(process.env.GOOGLE_APPLICATION_CREDENTIALS);

const admin = require("firebase-admin");

const app = express();
const port = process.env.PORT || 3000;




app.use(
  cors({
    
  })
);

app.use(express.json());

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});



// jwt middlewares
const verifyJWT = async (req, res, next) => {
  const token = req?.headers?.authorization?.split(' ')[1]
  console.log(token)
  if (!token) return res.status(401).send({ message: 'Unauthorized Access!' })
  try {
    const decoded = await admin.auth().verifyIdToken(token)
    req.tokenEmail = decoded.email
    console.log(decoded);
    next()
  } catch (err) {
    console.log(err)
    return res.status(401).send({ message: 'Unauthorized Access!', err })
  }
}



    // role veryfy

    const verifyADMIN = async(req,res,next)=>{
      const email = req.tokenEmail
      const user = await userCollection.findOne(email)
      if(!user || user?.role !== "admin")return res.status(403).send({message:"role",role:user?.role})
next()
    }


// data base 


const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@cluster0.elvmnnk.mongodb.net/?appName=Cluster0`;

// Create a MongoClient with a MongoClientOptions object to set the Stable API version
const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  },
});

async function run() {
  try {
    // Connect the client to the server	(optional starting in v4.7)
    // await client.connect();
    // Send a ping to confirm a successful connection
    // await client.db("admin").command({ ping: 1 });

    const BookCurier = client.db("BookCurier");

    const allUsers = BookCurier.collection("allUsers");
    const allBooks = BookCurier.collection("allBooks");
    const addToWhiteList = BookCurier.collection("addToWhiteList");
    const allOrders = BookCurier.collection("allOrders");
    const paymetCollection = BookCurier.collection("paymetCollection");

    //

    // role veryfy

    const verifyADMIN = async (req, res, next) => {
      const email = req.tokenEmail;
      const user = await allUsers.findOne(email);
      if (!user || user?.role !== "admin")
        return res.status(403).send({ message: "role", role: user?.role });
      next();
    };

    // save all user data  && post method

    app.post("/save-users", async (req, res) => {
      const data = req.body;
      const { email } = data;

      const alreadyExist = await allUsers.findOne({ email: email });
      if (alreadyExist) {
        const updateLoginTime = await allUsers.updateOne(
          { email },
          {
            $set: {
              login: new Date().toLocaleString(),
            },
          }
        );

        return res.status(409).send({
          message: "this email already in rigister in databage",
        });
      }

      const result = await allUsers.insertOne(data);

      res.send({
        message: "resigter sucessful",
      });
    });

    // all books save data base  && post method

    app.post("/all-books", async (req, res) => {
      const data = req.body;

      const result = await allBooks.insertOne(data);

      res.send({
        message: "resigter sucessful",
      });
    });

    // all whiteList books save data base  && post method

    app.post("/all-whiteList-books", async (req, res) => {
      const data = req.body;

      const result = await addToWhiteList.insertOne(data);

      res.send({
        message: "resigter sucessful",
      });
    });

    // all books save data base  && post method

    app.post("/all-orders", async (req, res) => {
      const data = req.body;

      const result = await allOrders.insertOne(data);

      res.send(result);
    });

    // all book unpublish data base  && patch method

    app.patch("/unpublish/:id", async (req, res) => {
      const id = req.params.id;

      const result = await allBooks.updateOne(
        { _id: new ObjectId(id) },
        {
          $set: {
            status: "Unpublish",
          },
        }
      );

      res.send(result);
    });

    // all book delete data base  && patch method

    app.delete("/delete/:id", async (req, res) => {
      const id = req.params.id;

      const result = await allBooks.deleteOne({ _id: new ObjectId(id) });
    });

    // all book unpublish data base  && patch method

    app.patch("/publish/:id", async (req, res) => {
      const id = req.params.id;

      const result = await allBooks.updateOne(
        { _id: new ObjectId(id) },
        {
          $set: {
            status: "publish",
          },
        }
      );

      res.send(result);
    });

    // all books Edit data base  && patch method

    app.patch("/book/:id", async (req, res) => {
      const id = req.params.id;
      const data = req.body;
      const findOne = await allBooks.findOne({ _id: new ObjectId(id) });

      if (findOne) {
        const update = await allBooks.updateOne(
          { _id: new ObjectId(id) },
          {
            $set: { ...data },
          }
        );

        return res.send(update);
      }

      res.send({
        message: "sorry ",
      });
    });

    // all books update user role data base  && patch method
    app.patch("/updateUserRole/:id", async (req, res) => {
      const id = req.params.id;

      const findOne = await allUsers.findOne({ _id: new ObjectId(id) });

      if (findOne) {
        const update = await allUsers.updateOne(
          { _id: new ObjectId(id) },
          {
            $set: {
              role: "admin",
            },
          }
        );

        return res.send(update);
      }

      res.send({
        message: "sorry ",
      });
    });

    // all books update user role LIbarian data base  && patch method
    app.patch("/updateUserLibarin/:id", async (req, res) => {
      const id = req.params.id;

      const findOne = await allUsers.findOne({ _id: new ObjectId(id) });

      if (findOne) {
        const update = await allUsers.updateOne(
          { _id: new ObjectId(id) },
          {
            $set: {
              role: "librarian",
            },
          }
        );

        return res.send(update);
      }

      res.send({
        message: "sorry ",
      });
    });

    // patch for cancle order

    app.patch("/cancle-order/:id", async (req, res) => {
      const id = req.params.id;

      const result = await allOrders.updateOne(
        { bookId: id },
        {
          $set: {
            status: "canceled",
          },
        }
      );

      res.send(result);
    });

    // patch for cancle order from lobrarian

    app.patch("/cancel-order-librarian/:id", async (req, res) => {
      const id = req.params.id;

      const result = await allOrders.updateOne(
        { _id: new ObjectId(id) },
        {
          $set: {
            status: "canceled",
          },
        }
      );

      res.send(result);
    });

    // patch for cancle order from lobrarian

    app.patch("/cancel-status-librarian/:id", async (req, res) => {
      const id = req.params.id;
      const { value } = req.body;

      const result = await allOrders.updateOne(
        { _id: new ObjectId(id) },
        {
          $set: {
            status: value,
          },
        }
      );

      res.send(result);
    });

    // get the login user
    app.get("/login-user-role/:email", async (req, res) => {
      const email = req.params.email;

      const result = await allUsers.findOne({ email: email });
      res.send(result);
    });

    // all books Edit data base  && patch method

    app.get("/book-details/:id", async (req, res) => {
      const id = req.params.id;

      const findOne = await allBooks.findOne({ _id: new ObjectId(id) });

      res.send(findOne);
    });

    // get the All book from database
    app.get("/all-books", async (req, res) => {
      const result = await allBooks.find().toArray();

      res.send(result);
    });

    // get the All book from database
    app.get("/all-cards", async (req, res) => {
      const result = await allBooks.find().toArray();

      res.send(result);
    });

    // get the All book from database
    app.get("/all-orders", async (req, res) => {
      const result = await allOrders.find().toArray();

      res.send(result);
    });

    // get the All whitelist book from database
    app.get("/all-whiteList-books", async (req, res) => {
      const result = await addToWhiteList.find().toArray();

      res.send(result);
    });

    // // get the for visuals book from database
    // app.get("/books", async (req, res) => {
    //   const result = await allBooks.find().toArray();
    //   console.log(result);
    //   res.send(result);
    // });

    // get the All users from database
    app.get("/all-users/:email", async (req, res) => {
      const email = req.params.email;
      const query = {
        email: {
          $ne: email,
        },
      };
      const result = await allUsers.find(query).toArray();

      // console.log(result);
      res.send(result);
    });

    // get the  book from database
    app.get("/book/:id", async (req, res) => {
      const id = req.params.id;
      const result = await allBooks.findOne({ _id: new ObjectId(id) });

      res.send(result);
    });

    // get all my invoice from database
    app.get("/all-invoice/:email", async (req, res) => {
      const email = req.params.email;
      const result = await paymetCollection
        .find({
          customer_email: email,
        })
        .toArray();

      res.send(result);
    });

    // get the  book from database
    app.get("/data-for-payment/:id", async (req, res) => {
      const id = req.params.id;
      const result = await allOrders.findOne({
        bookId: id,
      });

      res.send(result);
    });

    // payment

    app.post("/create-checkout-session", async (req, res) => {
      const paymentInfo = req.body;

      console.log(paymentInfo);
      const session = await stripe.checkout.sessions.create({
        line_items: [
          {
            // Provide the exact Price ID (for example, price_1234) of the product you want to sell
            price_data: {
              currency: "usd",
              product_data: {
                name: paymentInfo?.bookName,
              },
              unit_amount: paymentInfo?.bookPrice * 100,
            },
            quantity: 1,
          },
        ],
        customer_email: paymentInfo?.userEmail,
        mode: "payment",
        metadata: {
          bookId: paymentInfo?.bookId,
          customerNumber: paymentInfo?.customerNumber,
          orderId: paymentInfo?.orderId,
          bookName: paymentInfo?.bookName,
        },

        success_url: `${process.env.CLIENT_DOMAIN}/payment-success?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${process.env.CLIENT_DOMAIN}/dashboard`,
      });
      res.send({ url: session.url });
    });

    // after Payment

    app.post("/payment-success", async (req, res) => {
      const { sessionID } = req.body;

      try {
        const session = await stripe.checkout.sessions.retrieve(sessionID);

        const checkPayment = await paymetCollection.findOne({
          Transaction: session.payment_intent,
        });

        if (session.status === "complete" && !checkPayment) {
          const orderInfo = {
            booktId: session.metadata.bookId,
            bookName: session.metadata.bookName,
            Transaction: session.payment_intent,
            customer_email: session.customer_details.email,
            status: "pending",
            customer_name: session.customer_details.name,
            price: session.amount_total / 100,
            paymentDate: new Date().toLocaleDateString(),
          };

          const result = await paymetCollection.insertOne(orderInfo);

          if (result) {
            const PaidPayment = await allOrders.updateOne(
              { bookId: session.metadata.bookId },
              {
                $set: {
                  Payment: "Paid",
                },
              }
            );

            console.log("paid succe", PaidPayment);
          }

          const paymentTnx = await paymetCollection.findOne({
            Transaction: session.payment_intent,
          });
          console.log(paymentTnx);
          // res.send({ result});
          // res.send();
          //  await plants.updateOne(
          //    { _id: new ObjectId(session.metadata.ID) },

          //    {
          //      $inc: { Quantity: -1 },
          //    }
          //  );

          res.send({
            TransactionID: session.payment_intent,
            orderID: result.insertedId,
            paymentTnx,
            session,
          });
        }
      } catch (error) {
        console.log(error);
      }
    });

    console.log(
      "Pinged your deployment. You successfully connected to MongoDB!"
    );
  } finally {
    // Ensures that the client will close when you finish/error
    // await client.close();
  }
}
run().catch(console.dir);










// express 

app.get("/", (req, res) => {
  res.send("Hello World!");
});

app.listen(port, () => {
  console.log(`Example app listening on port ${port}`);
});

// libaryUser
// ZWL00qJwiZU46o5n
